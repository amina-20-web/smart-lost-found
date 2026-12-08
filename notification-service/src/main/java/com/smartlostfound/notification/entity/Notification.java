package com.smartlostfound.notification.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "lost_item_id")
    private Long lostItemId;

    @Column(name = "found_item_id")
    private Long foundItemId;

    @Column(name = "match_id")
    private Long matchId;

    @Column(name = "conversation_id")
    private Long conversationId;

    @Column(name = "sender_id")
    private Long senderId;

    @Column(name = "message_id")
    private Long messageId;

    @Column(name = "score")
    private Double score;

    @Column(name = "type", length = 30)
    private String type;

    @Column(name = "title", length = 200)
    private String title;

    @Column(name = "lost_item_title", length = 200)
    private String lostItemTitle;

    @Column(name = "found_item_title", length = 200)
    private String foundItemTitle;

    @Column(name = "message", nullable = false, length = 500)
    private String message;

    @Column(name = "is_read", nullable = false)
    private boolean read = false;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public Notification() {
    }

    public Notification(Long userId, Long lostItemId, Long foundItemId, Double score, String message) {
        this.userId = userId;
        this.lostItemId = lostItemId;
        this.foundItemId = foundItemId;
        this.score = score;
        this.message = message;
        this.type = (lostItemId != null || foundItemId != null || score != null) ? "MATCHING" : "GENERAL";
        this.title = "MATCHING".equals(this.type) ? "Nouvelle correspondance trouvée !" : "Notification";
        this.read = false;
        this.createdAt = LocalDateTime.now();
    }

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.type == null || this.type.isBlank()) {
            if (this.conversationId != null || this.messageId != null) {
                this.type = "MESSAGE";
            } else {
                this.type = (this.lostItemId != null || this.foundItemId != null || this.score != null)
                        ? "MATCHING"
                        : "GENERAL";
            }
        }
        if (this.title == null || this.title.isBlank()) {
            if ("MESSAGE".equalsIgnoreCase(this.type)) {
                this.title = "Nouveau message";
            } else {
                this.title = "MATCHING".equalsIgnoreCase(this.type)
                        ? "Nouvelle correspondance trouvée !"
                        : "Notification";
            }
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Long getLostItemId() {
        return lostItemId;
    }

    public void setLostItemId(Long lostItemId) {
        this.lostItemId = lostItemId;
    }

    public Long getFoundItemId() {
        return foundItemId;
    }

    public void setFoundItemId(Long foundItemId) {
        this.foundItemId = foundItemId;
    }

    public Long getMatchId() {
        return matchId;
    }

    public void setMatchId(Long matchId) {
        this.matchId = matchId;
    }

    public Double getScore() {
        return score;
    }

    public void setScore(Double score) {
        this.score = score;
    }

    public String getType() {
        if (type == null || type.isBlank()) {
            if (conversationId != null || messageId != null) {
                return "MESSAGE";
            }
            return (lostItemId != null || foundItemId != null || score != null) ? "MATCHING" : "GENERAL";
        }
        return type.toUpperCase();
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getTitle() {
        if (title == null || title.isBlank()) {
            if ("MESSAGE".equalsIgnoreCase(getType())) {
                return "Nouveau message";
            }
            return "MATCHING".equalsIgnoreCase(getType())
                    ? "Nouvelle correspondance trouvée !"
                    : "Notification";
        }
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getLostItemTitle() {
        return lostItemTitle;
    }

    public void setLostItemTitle(String lostItemTitle) {
        this.lostItemTitle = lostItemTitle;
    }

    public String getFoundItemTitle() {
        return foundItemTitle;
    }

    public void setFoundItemTitle(String foundItemTitle) {
        this.foundItemTitle = foundItemTitle;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public boolean isRead() {
        return read;
    }

    public void setRead(boolean read) {
        this.read = read;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public void setConversationId(Long conversationId) {
        this.conversationId = conversationId;
    }

    public Long getSenderId() {
        return senderId;
    }

    public void setSenderId(Long senderId) {
        this.senderId = senderId;
    }

    public Long getMessageId() {
        return messageId;
    }

    public void setMessageId(Long messageId) {
        this.messageId = messageId;
    }
}
