package com.smartlostfound.messaging.dto;

import jakarta.validation.constraints.NotNull;

public class CreateConversationRequest {

    @NotNull(message = "matchId est obligatoire.")
    private Long matchId;

    public CreateConversationRequest() {}

    public CreateConversationRequest(Long matchId) {
        this.matchId = matchId;
    }

    public Long getMatchId() {
        return matchId;
    }

    public void setMatchId(Long matchId) {
        this.matchId = matchId;
    }
}
