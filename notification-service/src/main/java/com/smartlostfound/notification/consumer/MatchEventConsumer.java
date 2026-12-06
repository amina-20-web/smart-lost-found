package com.smartlostfound.notification.consumer;

import com.smartlostfound.notification.config.RabbitMQConfig;
import com.smartlostfound.notification.dto.MatchFoundEvent;
import com.smartlostfound.notification.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Locale;

/**
 * Consommateur unique RabbitMQ pour les événements de correspondance.
 * Écoute la queue "notification.match.queue" et enregistre automatiquement
 * chaque événement MatchFoundEvent de manière idempotente (sans doublon).
 */
@Component
public class MatchEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(MatchEventConsumer.class);
    private final NotificationService notificationService;

    public MatchEventConsumer(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @RabbitListener(queues = RabbitMQConfig.QUEUE_NAME)
    public void handleMatchFoundEvent(MatchFoundEvent event) {
        if (event == null || event.getUserId() == null) {
            log.warn("[RabbitMQ] Événement MatchFoundEvent ignoré (userId absent).");
            return;
        }

        log.info("[RabbitMQ] MatchFoundEvent reçu : userId={}, lostItemId={}, foundItemId={}, score={}%",
                event.getUserId(), event.getLostItemId(), event.getFoundItemId(), event.getScore());

        String message;
        if (event.getMessage() != null && !event.getMessage().isBlank()) {
            message = event.getMessage();
        } else {
            String title = (event.getItemTitle() != null && !event.getItemTitle().isBlank())
                    ? event.getItemTitle()
                    : "votre objet";

            String location = (event.getLocation() != null && !event.getLocation().isBlank())
                    ? " à " + event.getLocation()
                    : "";

            double scoreValue = event.getScore() != null ? event.getScore() : 0.0;

            message = String.format(Locale.US, "Correspondance trouvée à %.1f%% pour '%s'%s",
                    scoreValue, title, location);
        }

        String title = (event.getTitle() != null && !event.getTitle().isBlank())
                ? event.getTitle()
                : "Nouvelle correspondance trouvée !";

        String type = (event.getNotificationType() != null && !event.getNotificationType().isBlank())
                ? event.getNotificationType().toUpperCase()
                : "MATCHING";

        notificationService.createNotification(
                event.getUserId(),
                event.getLostItemId(),
                event.getFoundItemId(),
                event.getMatchId(),
                event.getScore(),
                type,
                title,
                message,
                event.getLostItemTitle(),
                event.getFoundItemTitle()
        );

        log.info("[RabbitMQ] Notification traitée avec succès pour userId={}", event.getUserId());
    }
}
