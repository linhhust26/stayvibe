package com.stayvibe.booking.event;

import com.stayvibe.booking.entity.Booking;
import com.stayvibe.booking.entity.BookingStatus;
import com.stayvibe.booking.entity.PaymentMethod;
import com.stayvibe.booking.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Payload event (JSON) gửi lên RabbitMQ. Là ảnh chụp đầy đủ của đơn tại thời điểm phát sinh
 * ("event-carried state transfer") để consumer gửi email / đẩy WebSocket mà không cần query lại DB.
 * Đồng thời được phát như Spring application event để relay sau commit.
 *
 * @param eventId dùng làm correlation id cho publisher confirm và để consumer khử trùng lặp nếu cần
 */
public record BookingEvent(
        UUID eventId,
        BookingEventType type,
        Instant occurredAt,
        Long bookingId,
        String bookingCode,
        Long hotelId,
        String hotelName,
        Long roomTypeId,
        String roomTypeName,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        int numberOfNights,
        int numberOfRooms,
        int adults,
        int children,
        String guestFullName,
        String guestEmail,
        String guestPhoneNumber,
        String specialRequests,
        BigDecimal totalAmount,
        String currency,
        BookingStatus status,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        Instant holdExpiresAt
) {

    public static BookingEvent of(BookingEventType type, Booking booking, Instant occurredAt) {
        return new BookingEvent(
                UUID.randomUUID(),
                type,
                occurredAt,
                booking.getId(),
                booking.getBookingCode(),
                booking.getHotel().getId(),
                booking.getHotel().getName(),
                booking.getRoomType().getId(),
                booking.getRoomType().getName(),
                booking.getCheckInDate(),
                booking.getCheckOutDate(),
                booking.getNumberOfNights(),
                booking.getNumberOfRooms(),
                booking.getAdults(),
                booking.getChildren(),
                booking.getGuestFullName(),
                booking.getGuestEmail(),
                booking.getGuestPhoneNumber(),
                booking.getSpecialRequests(),
                booking.getTotalAmount(),
                booking.getCurrency(),
                booking.getStatus(),
                booking.getPaymentMethod(),
                booking.getPaymentStatus(),
                booking.getHoldExpiresAt()
        );
    }
}
