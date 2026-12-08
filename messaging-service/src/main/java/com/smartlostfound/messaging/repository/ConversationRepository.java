package com.smartlostfound.messaging.repository;

import com.smartlostfound.messaging.entity.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    Optional<Conversation> findByMatchId(Long matchId);

    @Query("SELECT c FROM Conversation c WHERE c.id IN :ids ORDER BY c.updatedAt DESC, c.id DESC")
    List<Conversation> findAllByIdInOrdered(@Param("ids") Collection<Long> ids);
}
