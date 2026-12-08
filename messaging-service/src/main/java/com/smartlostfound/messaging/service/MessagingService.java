package com.smartlostfound.messaging.service;

import com.smartlostfound.messaging.client.ItemInfoClient;
import com.smartlostfound.messaging.client.MatchVerificationClient;
import com.smartlostfound.messaging.dto.*;
import com.smartlostfound.messaging.entity.Conversation;
import com.smartlostfound.messaging.entity.ConversationParticipant;
import com.smartlostfound.messaging.entity.Message;
import com.smartlostfound.messaging.repository.ConversationParticipantRepository;
import com.smartlostfound.messaging.repository.ConversationRepository;
import com.smartlostfound.messaging.repository.MessageRepository;
import com.smartlostfound.messaging.websocket.WebSocketSessionRegistry;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class MessagingService {

    private final ConversationRepository conversationRepository;
    private final ConversationParticipantRepository participantRepository;
    private final MessageRepository messageRepository;
    private final MatchVerificationClient matchVerificationClient;
    private final ItemInfoClient itemInfoClient;
    private final WebSocketSessionRegistry sessionRegistry;
    private final MessageNotificationPublisher notificationPublisher;

    public MessagingService(ConversationRepository conversationRepository,
                            ConversationParticipantRepository participantRepository,
                            MessageRepository messageRepository,
                            MatchVerificationClient matchVerificationClient,
                            ItemInfoClient itemInfoClient,
                            WebSocketSessionRegistry sessionRegistry,
                            MessageNotificationPublisher notificationPublisher) {
        this.conversationRepository = conversationRepository;
        this.participantRepository = participantRepository;
        this.messageRepository = messageRepository;
        this.matchVerificationClient = matchVerificationClient;
        this.itemInfoClient = itemInfoClient;
        this.sessionRegistry = sessionRegistry;
        this.notificationPublisher = notificationPublisher;
    }

    @Transactional
    public ConversationSummaryDto getOrCreateConversationForMatch(Long matchId, Long authenticatedUserId, String authorizationHeader) {
        MatchVerificationResult verifiedMatch = matchVerificationClient.verifyMatchForUser(
                matchId, authenticatedUserId, authorizationHeader
        );

        Conversation conversation = conversationRepository.findByMatchId(matchId).orElse(null);
        if (conversation == null) {
            try {
                Conversation created = new Conversation(
                        verifiedMatch.getMatchId(),
                        verifiedMatch.getLostItemId(),
                        verifiedMatch.getFoundItemId()
                );
                conversation = conversationRepository.saveAndFlush(created);
                participantRepository.save(new ConversationParticipant(conversation.getId(), verifiedMatch.getLostUserId()));
                participantRepository.save(new ConversationParticipant(conversation.getId(), verifiedMatch.getFoundUserId()));
            } catch (DataIntegrityViolationException ex) {
                conversation = conversationRepository.findByMatchId(matchId)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Impossible d'ouvrir la conversation."));
            }
        }

        assertParticipant(conversation.getId(), authenticatedUserId);
        return toSummaryDto(conversation, authenticatedUserId);
    }

    @Transactional(readOnly = true)
    public List<ConversationSummaryDto> getUserConversations(Long userId) {
        List<ConversationParticipant> memberships = participantRepository.findByUserId(userId);
        if (memberships.isEmpty()) {
            return List.of();
        }
        Set<Long> convIds = new LinkedHashSet<>();
        for (ConversationParticipant p : memberships) {
            convIds.add(p.getConversationId());
        }
        List<Conversation> conversations = conversationRepository.findAllByIdInOrdered(convIds);
        List<ConversationSummaryDto> result = new ArrayList<>(conversations.size());
        for (Conversation conversation : conversations) {
            result.add(toSummaryDto(conversation, userId));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public ConversationSummaryDto getConversation(Long conversationId, Long userId) {
        Conversation conversation = requireConversationForParticipant(conversationId, userId);
        return toSummaryDto(conversation, userId);
    }

    @Transactional(readOnly = true)
    public Page<MessageDto> getMessages(Long conversationId, Long userId, int page, int size) {
        requireConversationForParticipant(conversationId, userId);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);

        Page<Message> messagePage = messageRepository.findByConversationIdOrderByCreatedAtDescIdDesc(
                conversationId,
                PageRequest.of(safePage, safeSize)
        );

        List<MessageDto> dtoList = new ArrayList<>(messagePage.getContent().size());
        for (Message msg : messagePage.getContent()) {
            dtoList.add(MessageDto.fromEntity(msg));
        }
        return new PageImpl<>(dtoList, messagePage.getPageable(), messagePage.getTotalElements());
    }

    @Transactional
    public MessageDto sendMessage(Long conversationId, Long senderId, String rawContent) {
        Conversation conversation = requireConversationForParticipant(conversationId, senderId);
        if (rawContent == null || rawContent.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le contenu du message est obligatoire.");
        }
        String normalizedContent = rawContent.trim();
        if (normalizedContent.length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le message dépasse 2000 caractères.");
        }

        Message saved = messageRepository.saveAndFlush(new Message(conversationId, senderId, normalizedContent));
        conversation.setUpdatedAt(saved.getCreatedAt() != null ? saved.getCreatedAt() : LocalDateTime.now());
        conversationRepository.save(conversation);

        List<Long> participantIds = getParticipantIds(conversationId);
        MessageDto dto = MessageDto.fromEntity(saved);

        // Broadcast to all connected participants after DB persistence
        sessionRegistry.broadcastToParticipants(participantIds, WebSocketEvent.newMessage(dto));

        // Publish asynchronous notification event for the recipient ONLY (never the sender)
        ConversationParticipantDto senderProfile = itemInfoClient.getPublicUserProfile(senderId);
        String senderName = senderProfile != null && senderProfile.getFullName() != null
                ? senderProfile.getFullName()
                : "Utilisateur #" + senderId;
        String preview = normalizedContent.length() > 120
                ? normalizedContent.substring(0, 117) + "..."
                : normalizedContent;

        for (Long participantId : participantIds) {
            if (!participantId.equals(senderId)) {
                MessageNotificationEvent notifEvent = new MessageNotificationEvent(
                        participantId,
                        senderId,
                        senderName,
                        conversationId,
                        conversation.getMatchId(),
                        saved.getId(),
                        preview,
                        "Nouveau message de " + senderName
                );
                notificationPublisher.publishMessageSent(notifEvent);
            }
        }

        return dto;
    }

    @Transactional
    public int markConversationRead(Long conversationId, Long userId) {
        requireConversationForParticipant(conversationId, userId);
        LocalDateTime now = LocalDateTime.now();
        int updated = messageRepository.markUnreadMessagesAsRead(conversationId, userId, now);
        if (updated > 0) {
            List<Long> participantIds = getParticipantIds(conversationId);
            sessionRegistry.broadcastToParticipants(
                    participantIds,
                    WebSocketEvent.messagesRead(conversationId, userId, now, updated)
            );
        }
        return updated;
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        List<ConversationParticipant> memberships = participantRepository.findByUserId(userId);
        if (memberships.isEmpty()) {
            return 0L;
        }
        List<Long> convIds = new ArrayList<>(memberships.size());
        for (ConversationParticipant p : memberships) {
            convIds.add(p.getConversationId());
        }
        return messageRepository.countUnreadInConversations(convIds, userId);
    }

    public boolean isParticipant(Long conversationId, Long userId) {
        if (conversationId == null || userId == null) {
            return false;
        }
        return participantRepository.existsByConversationIdAndUserId(conversationId, userId);
    }

    private Conversation requireConversationForParticipant(Long conversationId, Long userId) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conversation introuvable."));
        assertParticipant(conversationId, userId);
        return conversation;
    }

    private void assertParticipant(Long conversationId, Long userId) {
        if (!participantRepository.existsByConversationIdAndUserId(conversationId, userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès refusé à cette conversation.");
        }
    }

    private List<Long> getParticipantIds(Long conversationId) {
        List<ConversationParticipant> participants = participantRepository.findByConversationId(conversationId);
        List<Long> ids = new ArrayList<>(participants.size());
        for (ConversationParticipant p : participants) {
            ids.add(p.getUserId());
        }
        return ids;
    }

    private ConversationSummaryDto toSummaryDto(Conversation conversation, Long currentUserId) {
        ConversationSummaryDto dto = new ConversationSummaryDto();
        dto.setId(conversation.getId());
        dto.setMatchId(conversation.getMatchId());
        dto.setLostItemId(conversation.getLostItemId());
        dto.setFoundItemId(conversation.getFoundItemId());
        dto.setCreatedAt(conversation.getCreatedAt());
        dto.setUpdatedAt(conversation.getUpdatedAt());

        List<Long> participantIds = getParticipantIds(conversation.getId());
        dto.setParticipantIds(participantIds);

        Long otherUserId = null;
        for (Long participantId : participantIds) {
            if (!participantId.equals(currentUserId)) {
                otherUserId = participantId;
                break;
            }
        }
        if (otherUserId != null) {
            dto.setOtherParticipant(itemInfoClient.getPublicUserProfile(otherUserId));
        }

        dto.setLostItem(itemInfoClient.getItemSummary(conversation.getLostItemId()));
        dto.setFoundItem(itemInfoClient.getItemSummary(conversation.getFoundItemId()));

        messageRepository.findTopByConversationIdOrderByCreatedAtDescIdDesc(conversation.getId())
                .map(MessageDto::fromEntity)
                .ifPresent(dto::setLastMessage);

        dto.setUnreadCount(messageRepository.countByConversationIdAndSenderIdNotAndReadAtIsNull(
                conversation.getId(), currentUserId
        ));
        return dto;
    }
}
