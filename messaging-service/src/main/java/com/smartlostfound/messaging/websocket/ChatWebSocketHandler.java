package com.smartlostfound.messaging.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartlostfound.messaging.dto.WebSocketCommand;
import com.smartlostfound.messaging.dto.WebSocketEvent;
import com.smartlostfound.messaging.service.MessagingService;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@Component
public class ChatWebSocketHandler extends TextWebSocketHandler {

    private final WebSocketSessionRegistry sessionRegistry;
    private final MessagingService messagingService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public ChatWebSocketHandler(WebSocketSessionRegistry sessionRegistry,
                                MessagingService messagingService) {
        this.sessionRegistry = sessionRegistry;
        this.messagingService = messagingService;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        Long userId = getAuthenticatedUserId(session);
        if (userId == null) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }
        sessionRegistry.registerSession(userId, session);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        Long userId = getAuthenticatedUserId(session);
        if (userId == null) {
            sessionRegistry.sendEvent(session, WebSocketEvent.error("Session non authentifiée."));
            return;
        }

        try {
            WebSocketCommand cmd = objectMapper.readValue(message.getPayload(), WebSocketCommand.class);
            if (cmd == null || cmd.getType() == null) {
                sessionRegistry.sendEvent(session, WebSocketEvent.error("Commande WebSocket invalide."));
                return;
            }

            String type = cmd.getType().trim().toUpperCase();
            switch (type) {
                case "SUBSCRIBE" -> {
                    if (cmd.getConversationId() == null || !messagingService.isParticipant(cmd.getConversationId(), userId)) {
                        sessionRegistry.sendEvent(session, WebSocketEvent.error("Accès refusé à cette conversation."));
                        return;
                    }
                    sessionRegistry.subscribe(session, cmd.getConversationId());
                    sessionRegistry.sendEvent(session, WebSocketEvent.subscribed(cmd.getConversationId()));
                }
                case "UNSUBSCRIBE" -> {
                    if (cmd.getConversationId() != null) {
                        sessionRegistry.unsubscribe(session, cmd.getConversationId());
                    }
                }
                case "SEND_MESSAGE" -> {
                    if (cmd.getConversationId() == null) {
                        sessionRegistry.sendEvent(session, WebSocketEvent.error("conversationId manquant."));
                        return;
                    }
                    messagingService.sendMessage(cmd.getConversationId(), userId, cmd.getContent());
                }
                case "MARK_READ" -> {
                    if (cmd.getConversationId() == null) {
                        sessionRegistry.sendEvent(session, WebSocketEvent.error("conversationId manquant."));
                        return;
                    }
                    messagingService.markConversationRead(cmd.getConversationId(), userId);
                }
                case "PING" -> {
                    // Keepalive ping ignored cleanly
                }
                default -> sessionRegistry.sendEvent(session, WebSocketEvent.error("Type de commande non supporté."));
            }
        } catch (ResponseStatusException ex) {
            sessionRegistry.sendEvent(session, WebSocketEvent.error(ex.getReason() != null ? ex.getReason() : "Action refusée."));
        } catch (Exception ex) {
            sessionRegistry.sendEvent(session, WebSocketEvent.error("Payload WebSocket invalide."));
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        Long userId = getAuthenticatedUserId(session);
        sessionRegistry.unregisterSession(userId, session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        Long userId = getAuthenticatedUserId(session);
        sessionRegistry.unregisterSession(userId, session);
    }

    private Long getAuthenticatedUserId(WebSocketSession session) {
        Object attr = session.getAttributes().get(JwtWebSocketHandshakeInterceptor.USER_ID_ATTR);
        return attr instanceof Long id ? id : null;
    }
}
