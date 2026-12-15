package com.stayvibe.booking.event;

/**
 * Loại sự kiện trong vòng đời đơn đặt phòng, kèm routing key trên exchange stayvibe.booking.events.
 */
public enum BookingEventType {
    BOOKING_CREATED("booking.created"),
    BOOKING_PAYMENT_CONFIRMED("booking.payment-confirmed"),
    BOOKING_CANCELLED("booking.cancelled"),
    BOOKING_EXPIRED("booking.expired"),
    BOOKING_CHECKED_IN("booking.checked-in"),
    BOOKING_CHECKED_OUT("booking.checked-out"),
    BOOKING_NO_SHOW("booking.no-show");

    private final String routingKey;

    BookingEventType(String routingKey) {
        this.routingKey = routingKey;
    }

    public String routingKey() {
        return routingKey;
    }
}
