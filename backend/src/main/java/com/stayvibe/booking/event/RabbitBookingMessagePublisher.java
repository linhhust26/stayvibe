package com.stayvibe.booking.event;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.rabbit.connection.CorrelationData;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.UUID;

import static com.stayvibe.messaging.MessagingTopology.BOOKING_DELAYED_EXCHANGE;
import static com.stayvibe.messaging.MessagingTopology.BOOKING_EVENTS_EXCHANGE;
import static com.stayvibe.messaging.MessagingTopology.BOOKING_EXPIRATION_ROUTING_KEY;
import static com.stayvibe.messaging.MessagingTopology.DELAY_HEADER;

/**
 * Producer RabbitMQ. Được gọi SAU KHI giao dịch đặt phòng đã commit (xem {@link BookingEventRelay}),
 * nên lỗi broker không bao giờ làm hỏng đơn đã tạo: chỉ ghi log, phần hết hạn giữ chỗ còn có
 * BookingHoldSweeper làm lưới an toàn.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "application.messaging.enabled", havingValue = "true", matchIfMissing = true)
public class RabbitBookingMessagePublisher implements BookingMessagePublisher {

    private final RabbitTemplate rabbitTemplate;

    @Override
    public void publish(BookingEvent event) {
        try {
            rabbitTemplate.convertAndSend(BOOKING_EVENTS_EXCHANGE, event.type().routingKey(), event,
                    message -> {
                        message.getMessageProperties().setDeliveryMode(MessageDeliveryMode.PERSISTENT);
                        message.getMessageProperties().setMessageId(event.eventId().toString());
                        return message;
                    },
                    new CorrelationData(event.eventId().toString()));
            log.debug("Đã publish {} cho đơn {}", event.type(), event.bookingCode());
        } catch (AmqpException exception) {
            log.error("Không publish được {} cho đơn {} – event bị bỏ qua", event.type(), event.bookingCode(), exception);
        }
    }

    @Override
    public void scheduleHoldExpiration(BookingExpirationMessage expirationMessage, Duration delay) {
        long delayMillis = Math.max(0, delay.toMillis());
        try {
            rabbitTemplate.convertAndSend(BOOKING_DELAYED_EXCHANGE, BOOKING_EXPIRATION_ROUTING_KEY, expirationMessage,
                    message -> {
                        message.getMessageProperties().setDeliveryMode(MessageDeliveryMode.PERSISTENT);
                        message.getMessageProperties().setHeader(DELAY_HEADER, delayMillis);
                        return message;
                    },
                    new CorrelationData(UUID.randomUUID().toString()));
            log.info("Hẹn hủy giữ chỗ đơn {} sau {} giây", expirationMessage.bookingCode(), delayMillis / 1000);
        } catch (AmqpException exception) {
            log.error("Không hẹn được hủy giữ chỗ đơn {} – sẽ do BookingHoldSweeper xử lý", expirationMessage.bookingCode(), exception);
        }
    }
}
