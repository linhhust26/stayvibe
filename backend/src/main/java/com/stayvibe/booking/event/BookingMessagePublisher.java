package com.stayvibe.booking.event;

import java.time.Duration;

/**
 * Cổng ra message broker. Tách interface để test/chạy offline dùng bản ghi log thay vì RabbitMQ.
 */
public interface BookingMessagePublisher {

    void publish(BookingEvent event);

    void scheduleHoldExpiration(BookingExpirationMessage message, Duration delay);
}
