package com.smartlostfound.messaging.dto;

import java.time.LocalDateTime;
import java.util.List;

public class ConversationSummaryDto {

    private Long id;
    private Long matchId;
    private Long lostItemId;
    private Long foundItemId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<Long> participantIds;
    private ConversationParticipantDto otherParticipant;
    private ItemSummaryDto lostItem;
    private ItemSummaryDto foundItem;
    private MessageDto lastMessage;
    private long unreadCount;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getMatchId() {
        return matchId;
    }

    public void setMatchId(Long matchId) {
        this.matchId = matchId;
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

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public List<Long> getParticipantIds() {
        return participantIds;
    }

    public void setParticipantIds(List<Long> participantIds) {
        this.participantIds = participantIds;
    }

    public ConversationParticipantDto getOtherParticipant() {
        return otherParticipant;
    }

    public void setOtherParticipant(ConversationParticipantDto otherParticipant) {
        this.otherParticipant = otherParticipant;
    }

    public ItemSummaryDto getLostItem() {
        return lostItem;
    }

    public void setLostItem(ItemSummaryDto lostItem) {
        this.lostItem = lostItem;
    }

    public ItemSummaryDto getFoundItem() {
        return foundItem;
    }

    public void setFoundItem(ItemSummaryDto foundItem) {
        this.foundItem = foundItem;
    }

    public MessageDto getLastMessage() {
        return lastMessage;
    }

    public void setLastMessage(MessageDto lastMessage) {
        this.lastMessage = lastMessage;
    }

    public long getUnreadCount() {
        return unreadCount;
    }

    public void setUnreadCount(long unreadCount) {
        this.unreadCount = unreadCount;
    }
}
