package com.smartlostfound.messaging.repository;

import com.smartlostfound.messaging.entity.Message;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Optional;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    Page<Message> findByConversationIdOrderByCreatedAtDescIdDesc(Long conversationId, Pageable pageable);

    Optional<Message> findTopByConversationIdOrderByCreatedAtDescIdDesc(Long conversationId);

    long countByConversationIdAndSenderIdNotAndReadAtIsNull(Long conversationId, Long userId);

    @Query("SELECT COUNT(m) FROM Message m WHERE m.conversationId IN :conversationIds AND m.senderId <> :userId AND m.readAt IS NULL")
    long countUnreadInConversations(@Param("conversationIds") Collection<Long> conversationIds,
                                    @Param("userId") Long userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Message m SET m.readAt = :readAt WHERE m.conversationId = :conversationId AND m.senderId <> :userId AND m.readAt IS NULL")
    int markUnreadMessagesAsRead(@Param("conversationId") Long conversationId,
                                 @Param("userId") Long userId,
                                 @Param("readAt") LocalDateTime readAt);
}
