package com.stayvibe.booking.dto;

import com.stayvibe.booking.entity.Booking;
import com.stayvibe.booking.entity.BookingStatus;
import java.math.BigDecimal;
import java.time.LocalDate;

public record BookingHistoryItem(String bookingCode, String hotelName, String roomTypeName,
                                 LocalDate checkInDate, LocalDate checkOutDate,
                                 BigDecimal totalAmount, BookingStatus status) {
    public static BookingHistoryItem fromEntity(Booking booking) {
        return new BookingHistoryItem(booking.getBookingCode(), booking.getHotel().getName(),
                booking.getRoomType().getName(), booking.getCheckInDate(), booking.getCheckOutDate(),
                booking.getTotalAmount(), booking.getStatus());
    }
}
