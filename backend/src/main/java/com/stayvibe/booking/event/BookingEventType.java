package com.stayvibe.booking.event;

/**
 * Loại sự kiện trong vòng đời đơn đặt phòng, kèm routing key trên exchange stayvibe.booking.events.
 */
public enum BookingEventType {
    BOOKING_CREATED("booking.created"),
    BOOKING_PAYMENT_CONFIRMED("booking.payment-confirmed"),
    BOOKING_CANCELLED("booking.cancelled"),
    BOOKING_EXPIRED("booking.expired");

    private final String routingKey;

    BookingEventType(String routingKey) {
        this.routingKey = routingKey;
    }

    public String routingKey() {
        return routingKey;
    }
}
