package com.stayvibe.booking.event;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Dùng khi application.messaging.enabled=false (test, demo không có broker): chỉ ghi log.
 */
@Slf4j
@Component
@ConditionalOnProperty(name = "application.messaging.enabled", havingValue = "false")
public class LoggingBookingMessagePublisher implements BookingMessagePublisher {

    @Override
    public void publish(BookingEvent event) {
        log.info("[messaging disabled] {} – đơn {}", event.type(), event.bookingCode());
    }

    @Override
    public void scheduleHoldExpiration(BookingExpirationMessage message, Duration delay) {
        log.info("[messaging disabled] hẹn hủy giữ chỗ đơn {} sau {}", message.bookingCode(), delay);
    }
}
