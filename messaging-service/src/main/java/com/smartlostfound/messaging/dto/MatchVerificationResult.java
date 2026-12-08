package com.smartlostfound.messaging.dto;

public class MatchVerificationResult {

    private Long matchId;
    private String status;
    private Long lostItemId;
    private Long foundItemId;
    private Long lostUserId;
    private Long foundUserId;

    public MatchVerificationResult() {}

    public MatchVerificationResult(Long matchId, String status, Long lostItemId, Long foundItemId, Long lostUserId, Long foundUserId) {
        this.matchId = matchId;
        this.status = status;
        this.lostItemId = lostItemId;
        this.foundItemId = foundItemId;
        this.lostUserId = lostUserId;
        this.foundUserId = foundUserId;
    }

    public Long getMatchId() {
        return matchId;
    }

    public void setMatchId(Long matchId) {
        this.matchId = matchId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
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

    public Long getLostUserId() {
        return lostUserId;
    }

    public void setLostUserId(Long lostUserId) {
        this.lostUserId = lostUserId;
    }

    public Long getFoundUserId() {
        return foundUserId;
    }

    public void setFoundUserId(Long foundUserId) {
        this.foundUserId = foundUserId;
    }
}
