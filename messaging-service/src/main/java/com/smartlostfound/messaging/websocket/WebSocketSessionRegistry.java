package com.smartlostfound.messaging.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.smartlostfound.messaging.dto.WebSocketEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.util.Collection;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class WebSocketSessionRegistry {

    private static final Logger log = LoggerFactory.getLogger(WebSocketSessionRegistry.class);

    private final Map<Long, Set<WebSocketSession>> userSessions = new ConcurrentHashMap<>();
    private final Map<String, Set<Long>> sessionSubscriptions = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper;

    public WebSocketSessionRegistry() {
        this.objectMapper = new ObjectMapper();
        this.objectMapper.registerModule(new JavaTimeModule());
        this.objectMapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
    }

    public void registerSession(Long userId, WebSocketSession session) {
        userSessions.computeIfAbsent(userId, k -> ConcurrentHashMap.newKeySet()).add(session);
        sessionSubscriptions.putIfAbsent(session.getId(), ConcurrentHashMap.newKeySet());
    }

    public void unregisterSession(Long userId, WebSocketSession session) {
        sessionSubscriptions.remove(session.getId());
        if (userId != null) {
            Set<WebSocketSession> sessions = userSessions.get(userId);
            if (sessions != null) {
                sessions.remove(session);
                if (sessions.isEmpty()) {
                    userSessions.remove(userId, sessions);
                }
            }
        }
    }

    public void subscribe(WebSocketSession session, Long conversationId) {
        sessionSubscriptions.computeIfAbsent(session.getId(), k -> ConcurrentHashMap.newKeySet())
                .add(conversationId);
    }

    public void unsubscribe(WebSocketSession session, Long conversationId) {
        Set<Long> subs = sessionSubscriptions.get(session.getId());
        if (subs != null) {
            subs.remove(conversationId);
        }
    }

    public void broadcastToParticipants(Collection<Long> participantIds, WebSocketEvent event) {
        if (participantIds == null || participantIds.isEmpty() || event == null) {
            return;
        }
        String payload;
        try {
            payload = objectMapper.writeValueAsString(event);
        } catch (Exception ex) {
            log.warn("Erreur de serialisation WebSocketEvent: {}", ex.getMessage());
            return;
        }

        for (Long userId : participantIds) {
            Set<WebSocketSession> sessions = userSessions.get(userId);
            if (sessions == null || sessions.isEmpty()) {
                continue;
            }
            for (WebSocketSession session : sessions) {
                if (session.isOpen()) {
                    sendTextSynchronized(session, payload);
                }
            }
        }
    }

    public void sendEvent(WebSocketSession session, WebSocketEvent event) {
        if (session == null || !session.isOpen() || event == null) {
            return;
        }
        try {
            String payload = objectMapper.writeValueAsString(event);
            sendTextSynchronized(session, payload);
        } catch (Exception ex) {
            log.warn("Erreur lors de l'envoi d'un evenement WebSocket: {}", ex.getMessage());
        }
    }

    private void sendTextSynchronized(WebSocketSession session, String payload) {
        synchronized (session) {
            if (!session.isOpen()) {
                return;
            }
            try {
                session.sendMessage(new TextMessage(payload));
            } catch (IOException ex) {
                log.debug("Echec d'envoi WebSocket vers session {}: {}", session.getId(), ex.getMessage());
            }
        }
    }
}
