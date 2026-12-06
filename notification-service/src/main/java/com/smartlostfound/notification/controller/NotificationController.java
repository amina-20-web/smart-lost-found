package com.smartlostfound.notification.controller;

import com.smartlostfound.notification.entity.Notification;
import com.smartlostfound.notification.security.JwtTokenVerifier;
import com.smartlostfound.notification.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final JwtTokenVerifier jwtTokenVerifier;

    public NotificationController(NotificationService notificationService) {
        this(notificationService, null);
    }

    @Autowired
    public NotificationController(NotificationService notificationService, JwtTokenVerifier jwtTokenVerifier) {
        this.notificationService = notificationService;
        this.jwtTokenVerifier = jwtTokenVerifier;
    }

    private void assertSameUser(String authHeader, Long userId) {
        if (jwtTokenVerifier != null) {
            jwtTokenVerifier.assertSameUser(authHeader, userId);
        }
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Notification>> getUserNotifications(
            @PathVariable Long userId,
            @RequestParam(value = "type", required = false) String type,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        assertSameUser(authHeader, userId);
        return ResponseEntity.ok(notificationService.getNotificationsByUserId(userId, type));
    }

    @GetMapping("/user/{userId}/unread")
    public ResponseEntity<List<Notification>> getUnreadNotifications(
            @PathVariable Long userId,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        assertSameUser(authHeader, userId);
        return ResponseEntity.ok(notificationService.getUnreadNotificationsByUserId(userId));
    }

    @GetMapping("/user/{userId}/unread/count")
    public ResponseEntity<Long> getUnreadCount(
            @PathVariable Long userId,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        assertSameUser(authHeader, userId);
        return ResponseEntity.ok(notificationService.getUnreadCount(userId));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Notification> markAsRead(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        Notification existing = notificationService.getNotificationById(id);
        assertSameUser(authHeader, existing.getUserId());
        return ResponseEntity.ok(notificationService.markAsRead(id));
    }

    @PutMapping("/user/{userId}/read-all")
    public ResponseEntity<Void> markAllAsRead(
            @PathVariable Long userId,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        assertSameUser(authHeader, userId);
        notificationService.markAllAsRead(userId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNotification(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        Notification existing = notificationService.getNotificationById(id);
        assertSameUser(authHeader, existing.getUserId());
        notificationService.deleteNotification(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/test")
    public ResponseEntity<Notification> createTestNotification(
            @RequestBody Map<String, Object> payload,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        Long userId = Long.valueOf(payload.get("userId").toString());
        assertSameUser(authHeader, userId);

        Long lostItemId = payload.get("lostItemId") != null ? Long.valueOf(payload.get("lostItemId").toString()) : null;
        Long foundItemId = payload.get("foundItemId") != null ? Long.valueOf(payload.get("foundItemId").toString()) : null;
        Long matchId = payload.get("matchId") != null ? Long.valueOf(payload.get("matchId").toString()) : null;
        Double score = payload.get("score") != null ? Double.valueOf(payload.get("score").toString()) : null;
        String type = payload.get("type") != null ? payload.get("type").toString()
                : ((lostItemId != null || foundItemId != null) ? "MATCHING" : "GENERAL");
        String title = payload.get("title") != null ? payload.get("title").toString()
                : ("MATCHING".equalsIgnoreCase(type) ? "Nouvelle correspondance trouvée !" : "Information système");
        String message = payload.getOrDefault("message", "Nouvelle notification !").toString();
        String lostItemTitle = payload.get("lostItemTitle") != null ? payload.get("lostItemTitle").toString() : null;
        String foundItemTitle = payload.get("foundItemTitle") != null ? payload.get("foundItemTitle").toString() : null;

        Notification created = notificationService.createNotification(
                userId, lostItemId, foundItemId, matchId, score, type, title, message, lostItemTitle, foundItemTitle
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
