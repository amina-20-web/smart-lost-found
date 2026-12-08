package com.smartlostfound.notification.service;

import com.smartlostfound.notification.entity.Notification;
import com.smartlostfound.notification.repository.NotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public Notification createNotification(Long userId, Long lostItemId, Long foundItemId, Double score, String message) {
        String derivedType = (lostItemId != null || foundItemId != null || score != null) ? "MATCHING" : "GENERAL";
        String derivedTitle = "MATCHING".equals(derivedType) ? "Nouvelle correspondance trouvée !" : "Notification";
        return createNotification(userId, lostItemId, foundItemId, null, score, derivedType, derivedTitle, message, null, null);
    }

    @Transactional
    public Notification createNotification(
            Long userId,
            Long lostItemId,
            Long foundItemId,
            Long matchId,
            Double score,
            String type,
            String title,
            String message,
            String lostItemTitle,
            String foundItemTitle
    ) {
        if ("MATCHING".equalsIgnoreCase(type) && userId != null && lostItemId != null && foundItemId != null) {
            Optional<Notification> existing = notificationRepository
                    .findFirstByUserIdAndLostItemIdAndFoundItemId(userId, lostItemId, foundItemId);
            if (existing.isPresent()) {
                return existing.get();
            }
        }

        Notification notification = new Notification(userId, lostItemId, foundItemId, score, message);
        notification.setMatchId(matchId);
        notification.setType(type != null && !type.isBlank() ? type.toUpperCase() : notification.getType());
        if (title != null && !title.isBlank()) {
            notification.setTitle(title);
        }
        notification.setLostItemTitle(lostItemTitle);
        notification.setFoundItemTitle(foundItemTitle);
        return notificationRepository.save(notification);
    }

    @Transactional
    public Notification createMessageNotification(
            Long recipientId,
            Long senderId,
            Long conversationId,
            Long matchId,
            Long messageId,
            String title,
            String message
    ) {
        if (recipientId == null || recipientId.equals(senderId)) {
            return null;
        }
        if (messageId != null) {
            Optional<Notification> existing = notificationRepository.findFirstByUserIdAndMessageId(recipientId, messageId);
            if (existing.isPresent()) {
                return existing.get();
            }
        }
        Notification notification = new Notification(recipientId, null, null, null, message);
        notification.setType("MESSAGE");
        notification.setTitle(title != null && !title.isBlank() ? title : "Nouveau message");
        notification.setConversationId(conversationId);
        notification.setMatchId(matchId);
        notification.setSenderId(senderId);
        notification.setMessageId(messageId);
        return notificationRepository.save(notification);
    }

    @Transactional(readOnly = true)
    public List<Notification> getNotificationsByUserId(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public List<Notification> getNotificationsByUserId(Long userId, String typeFilter) {
        List<Notification> all = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        if (typeFilter == null || typeFilter.isBlank() || "ALL".equalsIgnoreCase(typeFilter)) {
            return all;
        }
        String normalized = typeFilter.trim().toUpperCase();
        return all.stream()
                .filter(n -> normalized.equalsIgnoreCase(n.getType()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Notification> getUnreadNotificationsByUserId(Long userId) {
        return notificationRepository.findByUserIdAndReadFalseOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    @Transactional(readOnly = true)
    public Notification getNotificationById(Long notificationId) {
        return notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Notification introuvable avec l'ID : " + notificationId
                ));
    }

    @Transactional
    public Notification markAsRead(Long notificationId) {
        Notification notification = getNotificationById(notificationId);
        notification.setRead(true);
        return notificationRepository.save(notification);
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        List<Notification> unreadList = notificationRepository.findByUserIdAndReadFalseOrderByCreatedAtDesc(userId);
        for (Notification notification : unreadList) {
            notification.setRead(true);
        }
        notificationRepository.saveAll(unreadList);
    }

    @Transactional
    public void deleteNotification(Long notificationId) {
        if (!notificationRepository.existsById(notificationId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Notification introuvable avec l'ID : " + notificationId
            );
        }
        notificationRepository.deleteById(notificationId);
    }
}
