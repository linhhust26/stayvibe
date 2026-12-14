package com.stayvibe.booking.entity;

/**
 * Vòng đời đơn đặt phòng.
 * <pre>
 *   PENDING_PAYMENT ──(thanh toán trong 15')──▶ CONFIRMED ──▶ CHECKED_IN ──▶ CHECKED_OUT
 *         │                                        │
 *         └──(quá hạn – RabbitMQ worker)──▶ EXPIRED └──▶ CANCELLED / NO_SHOW
 * </pre>
 * PENDING_PAYMENT vẫn GIỮ phòng (booking_rooms.active = true) để không ai khác đặt mất trong lúc khách chuyển khoản.
 */
public enum BookingStatus {
    PENDING_PAYMENT,
    CONFIRMED,
    CHECKED_IN,
    CHECKED_OUT,
    CANCELLED,
    EXPIRED,
    NO_SHOW
}
