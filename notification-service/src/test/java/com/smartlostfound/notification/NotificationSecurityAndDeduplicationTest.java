package com.smartlostfound.notification;

import com.smartlostfound.notification.consumer.MatchEventConsumer;
import com.smartlostfound.notification.consumer.MessageEventConsumer;
import com.smartlostfound.notification.controller.NotificationController;
import com.smartlostfound.notification.dto.MatchFoundEvent;
import com.smartlostfound.notification.dto.MessageNotificationEvent;
import com.smartlostfound.notification.entity.Notification;
import com.smartlostfound.notification.repository.NotificationRepository;
import com.smartlostfound.notification.security.JwtTokenVerifier;
import com.smartlostfound.notification.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class NotificationSecurityAndDeduplicationTest {

    private static final String TEST_SECRET = "smart-lost-found-secret-token-key-master-2026-secure";

    @Mock
    private NotificationRepository notificationRepository;

    private NotificationService notificationService;
    private JwtTokenVerifier jwtVerifier;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        notificationService = new NotificationService(notificationRepository);
        jwtVerifier = new JwtTokenVerifier(TEST_SECRET);
        NotificationController controller = new NotificationController(notificationService, jwtVerifier);
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    private String signToken(long userId) throws Exception {
        String header = Base64.getUrlEncoder().withoutPadding()
                .encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
        long exp = Instant.now().getEpochSecond() + 3600;
        String payloadJson = "{\"sub\":\"" + userId + "\",\"exp\":" + exp + "}";
        String payload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
        String input = header + "." + payload;
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(TEST_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String sig = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(mac.doFinal(input.getBytes(StandardCharsets.UTF_8)));
        return input + "." + sig;
    }

    @Test
    @DisplayName("RabbitMQ reprocessing does not create duplicate matching notifications")
    void testDuplicateMatchNotificationPrevented() {
        Notification existing = new Notification(5L, 10L, 20L, 91.5, "Correspondance");
        existing.setId(99L);
        existing.setType("MATCHING");
        when(notificationRepository.findFirstByUserIdAndLostItemIdAndFoundItemId(5L, 10L, 20L))
                .thenReturn(Optional.of(existing));

        MatchEventConsumer consumer = new MatchEventConsumer(notificationService);
        MatchFoundEvent event = new MatchFoundEvent();
        event.setUserId(5L);
        event.setLostItemId(10L);
        event.setFoundItemId(20L);
        event.setScore(91.5);
        event.setMessage("Correspondance");

        consumer.handleMatchFoundEvent(event);
        verify(notificationRepository, never()).save(any());
    }

    @Test
    @DisplayName("GET /user/{id} blocks unauthenticated (401) and unrelated user (403) callers")
    void testNotificationAccessControl() throws Exception {
        mockMvc.perform(get("/api/notifications/user/5"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/notifications/user/5")
                        .header("Authorization", "Bearer " + signToken(6L)))
                .andExpect(status().isForbidden());

        Notification matchNotif = new Notification(5L, 10L, 20L, 90.0, "Match");
        matchNotif.setType("MATCHING");
        Notification generalNotif = new Notification(5L, null, null, null, "Bienvenue");
        generalNotif.setType("GENERAL");
        when(notificationRepository.findByUserIdOrderByCreatedAtDesc(5L))
                .thenReturn(List.of(matchNotif, generalNotif));

        mockMvc.perform(get("/api/notifications/user/5?type=MATCHING")
                        .header("Authorization", "Bearer " + signToken(5L)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].type").value("MATCHING"));
    }

    @Test
    @DisplayName("PUT /{id}/read blocks another user from marking notification read")
    void testMarkReadOwnership() throws Exception {
        Notification existing = new Notification(5L, 10L, 20L, 90.0, "Match");
        existing.setId(42L);
        when(notificationRepository.findById(42L)).thenReturn(Optional.of(existing));

        mockMvc.perform(put("/api/notifications/42/read")
                        .header("Authorization", "Bearer " + signToken(99L)))
                .andExpect(status().isForbidden());

        assertEquals(false, existing.isRead());
    }

    @Test
    @DisplayName("MessageEventConsumer creates MESSAGE notification for recipient only and deduplicates by messageId")
    void testMessageEventConsumerAndDeduplication() {
        MessageEventConsumer consumer = new MessageEventConsumer(notificationService);

        MessageNotificationEvent selfEvent = new MessageNotificationEvent();
        selfEvent.setRecipientId(10L);
        selfEvent.setSenderId(10L);
        selfEvent.setConversationId(5L);
        selfEvent.setMessageId(100L);
        consumer.handleMessageSentEvent(selfEvent);
        verify(notificationRepository, never()).save(any());

        MessageNotificationEvent validEvent = new MessageNotificationEvent();
        validEvent.setRecipientId(20L);
        validEvent.setSenderId(10L);
        validEvent.setSenderName("Alice");
        validEvent.setConversationId(5L);
        validEvent.setMatchId(77L);
        validEvent.setMessageId(101L);
        validEvent.setPreview("Bonjour !");
        validEvent.setTitle("Nouveau message de Alice");

        when(notificationRepository.findFirstByUserIdAndMessageId(20L, 101L))
                .thenReturn(Optional.empty())
                .thenReturn(Optional.of(new Notification(20L, null, null, null, "Alice : Bonjour !")));
        when(notificationRepository.save(any(Notification.class))).thenAnswer(inv -> inv.getArgument(0));

        consumer.handleMessageSentEvent(validEvent);
        consumer.handleMessageSentEvent(validEvent);

        verify(notificationRepository, org.mockito.Mockito.times(1)).save(any(Notification.class));
    }
}
