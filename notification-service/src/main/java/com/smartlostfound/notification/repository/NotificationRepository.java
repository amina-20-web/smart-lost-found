package com.smartlostfound.notification.repository;

import com.smartlostfound.notification.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<Notification> findByUserIdAndReadFalseOrderByCreatedAtDesc(Long userId);

    long countByUserIdAndReadFalse(Long userId);

    Optional<Notification> findFirstByUserIdAndLostItemIdAndFoundItemId(Long userId, Long lostItemId, Long foundItemId);

    Optional<Notification> findFirstByUserIdAndMessageId(Long userId, Long messageId);
}
