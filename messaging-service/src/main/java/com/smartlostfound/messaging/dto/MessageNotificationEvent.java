package com.smartlostfound.messaging.dto;

public class MessageNotificationEvent {

    private Long recipientId;
    private Long senderId;
    private String senderName;
    private Long conversationId;
    private Long matchId;
    private Long messageId;
    private String preview;
    private String title;

    public MessageNotificationEvent() {}

    public MessageNotificationEvent(Long recipientId, Long senderId, String senderName,
                                    Long conversationId, Long matchId, Long messageId,
                                    String preview, String title) {
        this.recipientId = recipientId;
        this.senderId = senderId;
        this.senderName = senderName;
        this.conversationId = conversationId;
        this.matchId = matchId;
        this.messageId = messageId;
        this.preview = preview;
        this.title = title;
    }

    public Long getRecipientId() {
        return recipientId;
    }

    public void setRecipientId(Long recipientId) {
        this.recipientId = recipientId;
    }

    public Long getSenderId() {
        return senderId;
    }

    public void setSenderId(Long senderId) {
        this.senderId = senderId;
    }

    public String getSenderName() {
        return senderName;
    }

    public void setSenderName(String senderName) {
        this.senderName = senderName;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public void setConversationId(Long conversationId) {
        this.conversationId = conversationId;
    }

    public Long getMatchId() {
        return matchId;
    }

    public void setMatchId(Long matchId) {
        this.matchId = matchId;
    }

    public Long getMessageId() {
        return messageId;
    }

    public void setMessageId(Long messageId) {
        this.messageId = messageId;
    }

    public String getPreview() {
        return preview;
    }

    public void setPreview(String preview) {
        this.preview = preview;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }
}
