package com.stayvibe.messaging;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.CustomExchange;
import org.springframework.amqp.core.Declarables;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.ExchangeBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.boot.autoconfigure.amqp.RabbitTemplateCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static com.stayvibe.messaging.MessagingTopology.ALL_BOOKING_EVENTS_PATTERN;
import static com.stayvibe.messaging.MessagingTopology.BOOKING_CREATED_QUEUE;
import static com.stayvibe.messaging.MessagingTopology.BOOKING_CREATED_ROUTING_KEY;
import static com.stayvibe.messaging.MessagingTopology.BOOKING_DELAYED_EXCHANGE;
import static com.stayvibe.messaging.MessagingTopology.BOOKING_EVENTS_EXCHANGE;
import static com.stayvibe.messaging.MessagingTopology.BOOKING_EXPIRATION_QUEUE;
import static com.stayvibe.messaging.MessagingTopology.BOOKING_EXPIRATION_ROUTING_KEY;
import static com.stayvibe.messaging.MessagingTopology.DEAD_LETTER_EXCHANGE;
import static com.stayvibe.messaging.MessagingTopology.HOTEL_NOTIFICATION_QUEUE;
import static com.stayvibe.messaging.MessagingTopology.deadLetterQueueOf;

/**
 * Khai báo topology RabbitMQ. RabbitAdmin (auto-config) tự declare các bean dưới đây khi kết nối lần đầu –
 * idempotent, không cần tạo tay trên Management UI.
 */
@Slf4j
@Configuration
public class RabbitMqConfiguration {

    // ------------------------------------------------------------------ Exchanges

    @Bean
    public TopicExchange bookingEventsExchange() {
        return ExchangeBuilder.topicExchange(BOOKING_EVENTS_EXCHANGE).durable(true).build();
    }

    /**
     * Exchange kiểu {@code x-delayed-message} (plugin rabbitmq_delayed_message_exchange): message được broker
     * giữ lại đúng {@code x-delay} ms rồi mới route như một direct exchange. Nhờ đó mỗi đơn có hạn giữ chỗ riêng,
     * không cần cron quét DB mỗi giây và không bị "head-of-line blocking" như cách TTL + dead-letter.
     */
    @Bean
    public CustomExchange bookingDelayedExchange() {
        return new CustomExchange(BOOKING_DELAYED_EXCHANGE, "x-delayed-message", true, false,
                Map.of("x-delayed-type", "direct"));
    }

    @Bean
    public DirectExchange deadLetterExchange() {
        return ExchangeBuilder.directExchange(DEAD_LETTER_EXCHANGE).durable(true).build();
    }

    // ------------------------------------------------------------------ Queues

    @Bean
    public Queue bookingCreatedQueue() {
        return durableQueueWithDeadLetter(BOOKING_CREATED_QUEUE);
    }

    @Bean
    public Queue bookingExpirationQueue() {
        return durableQueueWithDeadLetter(BOOKING_EXPIRATION_QUEUE);
    }

    @Bean
    public Queue hotelNotificationQueue() {
        return durableQueueWithDeadLetter(HOTEL_NOTIFICATION_QUEUE);
    }

    // ------------------------------------------------------------------ Bindings

    @Bean
    public Binding bookingCreatedBinding() {
        return BindingBuilder.bind(bookingCreatedQueue()).to(bookingEventsExchange()).with(BOOKING_CREATED_ROUTING_KEY);
    }

    /**
     * Cùng một event "booking.created" được fan-out tới CẢ queue email và queue thông báo lễ tân
     * (pub/sub) – BookingService không cần biết có bao nhiêu bên quan tâm.
     */
    @Bean
    public Binding hotelNotificationBinding() {
        return BindingBuilder.bind(hotelNotificationQueue()).to(bookingEventsExchange()).with(ALL_BOOKING_EVENTS_PATTERN);
    }

    @Bean
    public Binding bookingExpirationBinding() {
        return BindingBuilder.bind(bookingExpirationQueue()).to(bookingDelayedExchange()).with(BOOKING_EXPIRATION_ROUTING_KEY).noargs();
    }

    /**
     * Dead-letter queue cho từng queue chính, binding vào stayvibe.dlx với routing key = tên DLQ.
     */
    @Bean
    public Declarables deadLetterDeclarables() {
        List<org.springframework.amqp.core.Declarable> declarables = new ArrayList<>();
        for (String queueName : List.of(BOOKING_CREATED_QUEUE, BOOKING_EXPIRATION_QUEUE, HOTEL_NOTIFICATION_QUEUE)) {
            String deadLetterQueueName = deadLetterQueueOf(queueName);
            Queue deadLetterQueue = QueueBuilder.durable(deadLetterQueueName).build();
            declarables.add(deadLetterQueue);
            declarables.add(BindingBuilder.bind(deadLetterQueue).to(deadLetterExchange()).with(deadLetterQueueName));
        }
        return new Declarables(declarables);
    }

    // ------------------------------------------------------------------ Serialization & publisher reliability

    /**
     * JSON thay vì Java serialization: đọc được trên Management UI, không lỗ hổng deserialization,
     * consumer viết bằng ngôn ngữ khác vẫn đọc được. Dùng chung ObjectMapper của Spring (hỗ trợ java.time).
     */
    @Bean
    public MessageConverter rabbitMessageConverter(ObjectMapper objectMapper) {
        return new Jackson2JsonMessageConverter(objectMapper, "com.stayvibe");
    }

    @Bean
    public RabbitTemplateCustomizer reliablePublishingCustomizer() {
        return rabbitTemplate -> {
            rabbitTemplate.setConfirmCallback((correlationData, acknowledged, cause) -> {
                if (!acknowledged) {
                    log.error("Broker từ chối message {}: {}", correlationData == null ? "?" : correlationData.getId(), cause);
                }
            });
            rabbitTemplate.setReturnsCallback(returned -> {
                // Delayed exchange luôn "trả về" message khi mandatory=true vì lúc publish nó chưa route ngay –
                // đây là hành vi đã biết của plugin, không phải lỗi.
                if (BOOKING_DELAYED_EXCHANGE.equals(returned.getExchange())) {
                    return;
                }
                log.error("Message không route được tới queue nào: exchange={}, routingKey={}, reply={}",
                        returned.getExchange(), returned.getRoutingKey(), returned.getReplyText());
            });
        };
    }

    private static Queue durableQueueWithDeadLetter(String queueName) {
        return QueueBuilder.durable(queueName)
                .deadLetterExchange(DEAD_LETTER_EXCHANGE)
                .deadLetterRoutingKey(deadLetterQueueOf(queueName))
                .build();
    }
}
