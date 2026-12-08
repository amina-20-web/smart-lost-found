package com.smartlostfound.messaging.controller;

import com.smartlostfound.messaging.dto.ConversationSummaryDto;
import com.smartlostfound.messaging.dto.CreateConversationRequest;
import com.smartlostfound.messaging.dto.MessageDto;
import com.smartlostfound.messaging.dto.SendMessageRequest;
import com.smartlostfound.messaging.security.JwtTokenVerifier;
import com.smartlostfound.messaging.service.MessagingService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/messaging")
public class MessagingController {

    private final MessagingService messagingService;
    private final JwtTokenVerifier jwtTokenVerifier;

    public MessagingController(MessagingService messagingService, JwtTokenVerifier jwtTokenVerifier) {
        this.messagingService = messagingService;
        this.jwtTokenVerifier = jwtTokenVerifier;
    }

    @GetMapping("/conversations")
    public ResponseEntity<List<ConversationSummaryDto>> getUserConversations(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long userId = jwtTokenVerifier.requireAuthenticatedUserId(authorization);
        return ResponseEntity.ok(messagingService.getUserConversations(userId));
    }

    @PostMapping("/conversations")
    public ResponseEntity<ConversationSummaryDto> createOrGetConversation(
            @Valid @RequestBody CreateConversationRequest request,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long userId = jwtTokenVerifier.requireAuthenticatedUserId(authorization);
        return ResponseEntity.ok(
                messagingService.getOrCreateConversationForMatch(request.getMatchId(), userId, authorization)
        );
    }

    @GetMapping("/conversations/{id}")
    public ResponseEntity<ConversationSummaryDto> getConversation(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long userId = jwtTokenVerifier.requireAuthenticatedUserId(authorization);
        return ResponseEntity.ok(messagingService.getConversation(id, userId));
    }

    @GetMapping("/conversations/{id}/messages")
    public ResponseEntity<Page<MessageDto>> getMessages(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long userId = jwtTokenVerifier.requireAuthenticatedUserId(authorization);
        return ResponseEntity.ok(messagingService.getMessages(id, userId, page, size));
    }

    @PostMapping("/conversations/{id}/messages")
    public ResponseEntity<MessageDto> sendMessage(
            @PathVariable Long id,
            @Valid @RequestBody SendMessageRequest request,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long userId = jwtTokenVerifier.requireAuthenticatedUserId(authorization);
        return ResponseEntity.ok(messagingService.sendMessage(id, userId, request.getContent()));
    }

    @PutMapping("/conversations/{id}/read")
    public ResponseEntity<Map<String, Object>> markConversationRead(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long userId = jwtTokenVerifier.requireAuthenticatedUserId(authorization);
        int updated = messagingService.markConversationRead(id, userId);
        return ResponseEntity.ok(Map.of(
                "conversationId", id,
                "updatedCount", updated
        ));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long userId = jwtTokenVerifier.requireAuthenticatedUserId(authorization);
        return ResponseEntity.ok(Map.of("unreadCount", messagingService.getUnreadCount(userId)));
    }
}
