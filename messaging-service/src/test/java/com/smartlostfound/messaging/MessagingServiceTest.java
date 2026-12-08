package com.smartlostfound.messaging;

import com.smartlostfound.messaging.client.ItemInfoClient;
import com.smartlostfound.messaging.client.MatchVerificationClient;
import com.smartlostfound.messaging.dto.*;
import com.smartlostfound.messaging.repository.ConversationParticipantRepository;
import com.smartlostfound.messaging.repository.ConversationRepository;
import com.smartlostfound.messaging.repository.MessageRepository;
import com.smartlostfound.messaging.service.MessageNotificationPublisher;
import com.smartlostfound.messaging.service.MessagingService;
import com.smartlostfound.messaging.websocket.WebSocketSessionRegistry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@SpringBootTest
class MessagingServiceTest {

    @Autowired
    private MessagingService messagingService;

    @Autowired
    private ConversationRepository conversationRepository;

    @Autowired
    private ConversationParticipantRepository participantRepository;

    @Autowired
    private MessageRepository messageRepository;

    @MockitoBean
    private MatchVerificationClient matchVerificationClient;

    @MockitoBean
    private ItemInfoClient itemInfoClient;

    @MockitoBean
    private MessageNotificationPublisher notificationPublisher;

    @MockitoBean
    private WebSocketSessionRegistry sessionRegistry;

    @BeforeEach
    void cleanDb() {
        messageRepository.deleteAll();
        participantRepository.deleteAll();
        conversationRepository.deleteAll();

        when(itemInfoClient.getPublicUserProfile(10L))
                .thenReturn(new ConversationParticipantDto(10L, "Alice Perdue", null));
        when(itemInfoClient.getPublicUserProfile(20L))
                .thenReturn(new ConversationParticipantDto(20L, "Bob Trouveur", null));
        when(itemInfoClient.getPublicUserProfile(30L))
                .thenReturn(new ConversationParticipantDto(30L, "Charlie Tiers", null));
        when(itemInfoClient.getItemSummary(100L)).thenReturn(new ItemSummaryDto());
        when(itemInfoClient.getItemSummary(200L)).thenReturn(new ItemSummaryDto());
    }

    @Test
    void createsSingleConversationPerMatchAndEnforcesParticipantSecurity() {
        when(matchVerificationClient.verifyMatchForUser(500L, 10L, "Bearer tokA"))
                .thenReturn(new MatchVerificationResult(500L, "NOTIFIED", 100L, 200L, 10L, 20L));
        when(matchVerificationClient.verifyMatchForUser(500L, 20L, "Bearer tokB"))
                .thenReturn(new MatchVerificationResult(500L, "NOTIFIED", 100L, 200L, 10L, 20L));
        when(matchVerificationClient.verifyMatchForUser(500L, 30L, "Bearer tokC"))
                .thenThrow(new ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN, "Accès refusé"));

        ConversationSummaryDto first = messagingService.getOrCreateConversationForMatch(500L, 10L, "Bearer tokA");
        ConversationSummaryDto second = messagingService.getOrCreateConversationForMatch(500L, 20L, "Bearer tokB");

        assertEquals(first.getId(), second.getId());
        assertEquals(1, conversationRepository.count());
        assertEquals(20L, first.getOtherParticipant().getId());
        assertEquals(10L, second.getOtherParticipant().getId());

        ResponseStatusException forbidden = assertThrows(ResponseStatusException.class,
                () -> messagingService.getOrCreateConversationForMatch(500L, 30L, "Bearer tokC"));
        assertEquals(403, forbidden.getStatusCode().value());

        ResponseStatusException forbiddenRead = assertThrows(ResponseStatusException.class,
                () -> messagingService.getMessages(first.getId(), 30L, 0, 20));
        assertEquals(403, forbiddenRead.getStatusCode().value());
    }

    @Test
    void sendsPersistsBroadcastsNotifiesRecipientAndTracksUnreadAndRead() {
        when(matchVerificationClient.verifyMatchForUser(600L, 10L, "Bearer tokA"))
                .thenReturn(new MatchVerificationResult(600L, "CONFIRMED", 100L, 200L, 10L, 20L));

        ConversationSummaryDto conv = messagingService.getOrCreateConversationForMatch(600L, 10L, "Bearer tokA");

        MessageDto sent1 = messagingService.sendMessage(conv.getId(), 10L, "Bonjour, avez-vous ma montre ?");
        MessageDto sent2 = messagingService.sendMessage(conv.getId(), 10L, "Je peux passer demain.");

        assertNotNull(sent1.getId());
        assertNotNull(sent2.getId());
        assertEquals(2L, messagingService.getUnreadCount(20L));
        assertEquals(0L, messagingService.getUnreadCount(10L));

        // Pagination check
        Page<MessageDto> page0 = messagingService.getMessages(conv.getId(), 20L, 0, 1);
        assertEquals(2, page0.getTotalElements());
        assertEquals(1, page0.getContent().size());

        // Broadcast + RabbitMQ notification sent strictly to recipient 20L
        ArgumentCaptor<MessageNotificationEvent> eventCaptor = ArgumentCaptor.forClass(MessageNotificationEvent.class);
        verify(notificationPublisher, times(2)).publishMessageSent(eventCaptor.capture());
        List<MessageNotificationEvent> events = eventCaptor.getAllValues();
        assertTrue(events.stream().allMatch(e -> Long.valueOf(20L).equals(e.getRecipientId())));
        assertTrue(events.stream().allMatch(e -> Long.valueOf(10L).equals(e.getSenderId())));
        verify(sessionRegistry, atLeast(2)).broadcastToParticipants(eq(List.of(10L, 20L)), any(WebSocketEvent.class));

        // Mark read updates unread count to 0 and broadcasts MESSAGES_READ
        int marked = messagingService.markConversationRead(conv.getId(), 20L);
        assertEquals(2, marked);
        assertEquals(0L, messagingService.getUnreadCount(20L));
    }
}
