package com.smartlostfound.notification.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE_NAME = "smartlostfound.exchange";
    public static final String QUEUE_NAME = "notification.match.queue";
    public static final String ROUTING_KEY = "match.found";
    public static final String MESSAGE_QUEUE_NAME = "notification.message.queue";
    public static final String MESSAGE_ROUTING_KEY = "message.sent";

    @Bean
    public DirectExchange exchange() {
        return new DirectExchange(EXCHANGE_NAME);
    }

    @Bean
    public Queue notificationQueue() {
        return new Queue(QUEUE_NAME, true);
    }

    @Bean
    public Binding binding(Queue notificationQueue, DirectExchange exchange) {
        return BindingBuilder.bind(notificationQueue).to(exchange).with(ROUTING_KEY);
    }

    @Bean
    public Queue messageNotificationQueue() {
        return new Queue(MESSAGE_QUEUE_NAME, true);
    }

    @Bean
    public Binding messageNotificationBinding(Queue messageNotificationQueue, DirectExchange exchange) {
        return BindingBuilder.bind(messageNotificationQueue).to(exchange).with(MESSAGE_ROUTING_KEY);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}