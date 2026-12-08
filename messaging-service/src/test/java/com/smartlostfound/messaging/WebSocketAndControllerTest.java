package com.smartlostfound.messaging;

import com.smartlostfound.messaging.client.ItemInfoClient;
import com.smartlostfound.messaging.client.MatchVerificationClient;
import com.smartlostfound.messaging.controller.MessagingController;
import com.smartlostfound.messaging.dto.*;
import com.smartlostfound.messaging.repository.ConversationParticipantRepository;
import com.smartlostfound.messaging.repository.ConversationRepository;
import com.smartlostfound.messaging.repository.MessageRepository;
import com.smartlostfound.messaging.service.MessageNotificationPublisher;
import com.smartlostfound.messaging.websocket.ChatWebSocketHandler;
import com.smartlostfound.messaging.websocket.JwtWebSocketHandshakeInterceptor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.ResponseEntity;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.net.URI;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest
class WebSocketAndControllerTest {

    private static final String TEST_SECRET = "test-unit-only-jwt-hmac-secret-key-2026";

    @Autowired
    private MessagingController messagingController;

    @Autowired
    private JwtWebSocketHandshakeInterceptor handshakeInterceptor;

    @Autowired
    private ChatWebSocketHandler chatWebSocketHandler;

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

    @BeforeEach
    void setup() {
        messageRepository.deleteAll();
        participantRepository.deleteAll();
        conversationRepository.deleteAll();

        when(itemInfoClient.getPublicUserProfile(10L))
                .thenReturn(new ConversationParticipantDto(10L, "Alice", null));
        when(itemInfoClient.getPublicUserProfile(20L))
                .thenReturn(new ConversationParticipantDto(20L, "Bob", null));
    }

    @Test
    void controllerRequiresJwtAndBlocksThirdPartyUser() throws Exception {
        String tokenA = "Bearer " + JwtTokenVerifierTest.signToken(TEST_SECRET, "10", Instant.now().getEpochSecond() + 3600);
        String tokenC = "Bearer " + JwtTokenVerifierTest.signToken(TEST_SECRET, "30", Instant.now().getEpochSecond() + 3600);

        when(matchVerificationClient.verifyMatchForUser(77L, 10L, tokenA))
                .thenReturn(new MatchVerificationResult(77L, "PROPOSED", 1L, 2L, 10L, 20L));

        assertThrows(ResponseStatusException.class, () -> messagingController.getUserConversations(null));

        ResponseEntity<ConversationSummaryDto> created = messagingController.createOrGetConversation(
                new CreateConversationRequest(77L), tokenA);
        Long convId = created.getBody().getId();

        ResponseStatusException forbidden = assertThrows(ResponseStatusException.class,
                () -> messagingController.sendMessage(convId, new SendMessageRequest("Intrusion"), tokenC));
        assertEquals(403, forbidden.getStatusCode().value());
    }

    @Test
    void websocketHandshakeAndSubscriptionEnforceAuthAndParticipantMembership() throws Exception {
        String tokenA = JwtTokenVerifierTest.signToken(TEST_SECRET, "10", Instant.now().getEpochSecond() + 3600);
        when(matchVerificationClient.verifyMatchForUser(88L, 10L, "Bearer " + tokenA))
                .thenReturn(new MatchVerificationResult(88L, "CONFIRMED", 5L, 6L, 10L, 20L));

        Long convId = messagingController.createOrGetConversation(
                new CreateConversationRequest(88L), "Bearer " + tokenA).getBody().getId();

        // Missing token handshake is rejected
        ServerHttpRequest badReq = mock(ServerHttpRequest.class);
        ServerHttpResponse badRes = mock(ServerHttpResponse.class);
        when(badReq.getHeaders()).thenReturn(new org.springframework.http.HttpHeaders());
        when(badReq.getURI()).thenReturn(URI.create("ws://localhost:8084/api/messaging/ws"));
        assertFalse(handshakeInterceptor.beforeHandshake(badReq, badRes, chatWebSocketHandler, new HashMap<>()));

        // Valid token handshake succeeds and populates authenticatedUserId
        ServerHttpRequest goodReq = mock(ServerHttpRequest.class);
        ServerHttpResponse goodRes = mock(ServerHttpResponse.class);
        when(goodReq.getHeaders()).thenReturn(new org.springframework.http.HttpHeaders());
        when(goodReq.getURI()).thenReturn(URI.create("ws://localhost:8084/api/messaging/ws?token=" + tokenA));
        Map<String, Object> attrsA = new HashMap<>();
        assertTrue(handshakeInterceptor.beforeHandshake(goodReq, goodRes, chatWebSocketHandler, attrsA));
        assertEquals(10L, attrsA.get(JwtWebSocketHandshakeInterceptor.USER_ID_ATTR));

        // Session A sends a WebSocket message and Session B (user 20) receives it
        WebSocketSession sessionA = mock(WebSocketSession.class);
        when(sessionA.getId()).thenReturn("sess-a");
        when(sessionA.getAttributes()).thenReturn(attrsA);
        when(sessionA.isOpen()).thenReturn(true);

        Map<String, Object> attrsB = new HashMap<>();
        attrsB.put(JwtWebSocketHandshakeInterceptor.USER_ID_ATTR, 20L);
        WebSocketSession sessionB = mock(WebSocketSession.class);
        when(sessionB.getId()).thenReturn("sess-b");
        when(sessionB.getAttributes()).thenReturn(attrsB);
        when(sessionB.isOpen()).thenReturn(true);

        chatWebSocketHandler.afterConnectionEstablished(sessionA);
        chatWebSocketHandler.afterConnectionEstablished(sessionB);

        chatWebSocketHandler.handleMessage(sessionA,
                new TextMessage("{\"type\":\"SEND_MESSAGE\",\"conversationId\":" + convId + ",\"content\":\"Hello WS!\"}"));

        verify(sessionB, atLeastOnce()).sendMessage(argThat(msg ->
                msg instanceof TextMessage tm && tm.getPayload().contains("Hello WS!") && tm.getPayload().contains("NEW_MESSAGE")));

        // User 30 (non-participant) cannot subscribe or send
        Map<String, Object> attrsC = new HashMap<>();
        attrsC.put(JwtWebSocketHandshakeInterceptor.USER_ID_ATTR, 30L);
        WebSocketSession sessionC = mock(WebSocketSession.class);
        when(sessionC.getId()).thenReturn("sess-c");
        when(sessionC.getAttributes()).thenReturn(attrsC);
        when(sessionC.isOpen()).thenReturn(true);
        chatWebSocketHandler.afterConnectionEstablished(sessionC);

        chatWebSocketHandler.handleMessage(sessionC,
                new TextMessage("{\"type\":\"SUBSCRIBE\",\"conversationId\":" + convId + "}"));
        verify(sessionC, atLeastOnce()).sendMessage(argThat(msg ->
                msg instanceof TextMessage tm && tm.getPayload().contains("\"type\":\"ERROR\"")));

        chatWebSocketHandler.afterConnectionClosed(sessionA, CloseStatus.NORMAL);
        chatWebSocketHandler.afterConnectionClosed(sessionB, CloseStatus.NORMAL);
        chatWebSocketHandler.afterConnectionClosed(sessionC, CloseStatus.NORMAL);
    }
}
