package com.smartlostfound.messaging.dto;

import java.time.LocalDateTime;

public class WebSocketEvent {

    private String type;
    private Long conversationId;
    private MessageDto message;
    private Long readerId;
    private LocalDateTime readAt;
    private Integer updatedCount;
    private String error;

    public WebSocketEvent() {}

    public static WebSocketEvent newMessage(MessageDto message) {
        WebSocketEvent event = new WebSocketEvent();
        event.setType("NEW_MESSAGE");
        event.setConversationId(message.getConversationId());
        event.setMessage(message);
        return event;
    }

    public static WebSocketEvent messagesRead(Long conversationId, Long readerId, LocalDateTime readAt, int updatedCount) {
        WebSocketEvent event = new WebSocketEvent();
        event.setType("MESSAGES_READ");
        event.setConversationId(conversationId);
        event.setReaderId(readerId);
        event.setReadAt(readAt);
        event.setUpdatedCount(updatedCount);
        return event;
    }

    public static WebSocketEvent subscribed(Long conversationId) {
        WebSocketEvent event = new WebSocketEvent();
        event.setType("SUBSCRIBED");
        event.setConversationId(conversationId);
        return event;
    }

    public static WebSocketEvent error(String error) {
        WebSocketEvent event = new WebSocketEvent();
        event.setType("ERROR");
        event.setError(error);
        return event;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public void setConversationId(Long conversationId) {
        this.conversationId = conversationId;
    }

    public MessageDto getMessage() {
        return message;
    }

    public void setMessage(MessageDto message) {
        this.message = message;
    }

    public Long getReaderId() {
        return readerId;
    }

    public void setReaderId(Long readerId) {
        this.readerId = readerId;
    }

    public LocalDateTime getReadAt() {
        return readAt;
    }

    public void setReadAt(LocalDateTime readAt) {
        this.readAt = readAt;
    }

    public Integer getUpdatedCount() {
        return updatedCount;
    }

    public void setUpdatedCount(Integer updatedCount) {
        this.updatedCount = updatedCount;
    }

    public String getError() {
        return error;
    }

    public void setError(String error) {
        this.error = error;
    }
}
