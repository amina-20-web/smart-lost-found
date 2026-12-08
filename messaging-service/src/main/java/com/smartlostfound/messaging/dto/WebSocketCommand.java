package com.smartlostfound.messaging.dto;

public class WebSocketCommand {

    private String type;
    private Long conversationId;
    private String content;

    public WebSocketCommand() {}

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

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }
}
