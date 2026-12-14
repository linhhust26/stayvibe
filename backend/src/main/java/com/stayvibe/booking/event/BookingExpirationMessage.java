package com.stayvibe.booking.event;

import java.time.Instant;

/**
 * Message hẹn giờ trên delayed exchange: "tới {@code holdExpiresAt}, kiểm tra và hủy giữ chỗ của đơn này nếu chưa thanh toán".
 */
public record BookingExpirationMessage(String bookingCode, Instant holdExpiresAt) {
}
