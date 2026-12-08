package com.smartlostfound.notification.consumer;

import com.smartlostfound.notification.config.RabbitMQConfig;
import com.smartlostfound.notification.dto.MessageNotificationEvent;
import com.smartlostfound.notification.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class MessageEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(MessageEventConsumer.class);
    private final NotificationService notificationService;

    public MessageEventConsumer(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @RabbitListener(queues = RabbitMQConfig.MESSAGE_QUEUE_NAME)
    public void handleMessageSentEvent(MessageNotificationEvent event) {
        if (event == null || event.getRecipientId() == null) {
            return;
        }
        if (event.getRecipientId().equals(event.getSenderId())) {
            return;
        }

        String senderName = (event.getSenderName() != null && !event.getSenderName().isBlank())
                ? event.getSenderName()
                : "Un utilisateur";
        String title = (event.getTitle() != null && !event.getTitle().isBlank())
                ? event.getTitle()
                : "Nouveau message de " + senderName;
        String preview = (event.getPreview() != null && !event.getPreview().isBlank())
                ? event.getPreview()
                : "Vous avez reçu un nouveau message privé.";

        String messageText = senderName + " : " + preview;
        if (messageText.length() > 500) {
            messageText = messageText.substring(0, 497) + "...";
        }

        notificationService.createMessageNotification(
                event.getRecipientId(),
                event.getSenderId(),
                event.getConversationId(),
                event.getMatchId(),
                event.getMessageId(),
                title,
                messageText
        );

        log.info("[RabbitMQ] Notification MESSAGE créée pour recipientId={}, conversationId={}",
                event.getRecipientId(), event.getConversationId());
    }
}
