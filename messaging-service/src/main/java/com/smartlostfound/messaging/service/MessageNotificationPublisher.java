package com.smartlostfound.messaging.service;

import com.smartlostfound.messaging.config.RabbitMQConfig;
import com.smartlostfound.messaging.dto.MessageNotificationEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
public class MessageNotificationPublisher {

    private static final Logger log = LoggerFactory.getLogger(MessageNotificationPublisher.class);
    private final RabbitTemplate rabbitTemplate;

    public MessageNotificationPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void publishMessageSent(MessageNotificationEvent event) {
        if (event == null || event.getRecipientId() == null || event.getSenderId() == null) {
            return;
        }
        // Never notify the sender about their own message
        if (event.getRecipientId().equals(event.getSenderId())) {
            return;
        }
        try {
            rabbitTemplate.convertAndSend(
                    RabbitMQConfig.EXCHANGE_NAME,
                    RabbitMQConfig.MESSAGE_ROUTING_KEY,
                    event
            );
        } catch (Exception ex) {
            log.warn("Impossible de publier l'evenement message.sent sur RabbitMQ pour conversationId={}: {}",
                    event.getConversationId(), ex.getMessage());
        }
    }
}
