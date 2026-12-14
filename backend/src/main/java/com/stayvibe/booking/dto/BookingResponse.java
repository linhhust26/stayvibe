package com.stayvibe.booking.dto;

import com.stayvibe.booking.entity.Booking;
import com.stayvibe.booking.entity.BookingStatus;
import com.stayvibe.booking.entity.PaymentMethod;
import com.stayvibe.booking.entity.PaymentStatus;
import com.stayvibe.hotel.entity.Hotel;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public record BookingResponse(
        String bookingCode,
        BookingStatus status,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        String cardLastFourDigits,
        BookedHotel hotel,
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
        String estimatedArrivalTime,
        PriceBreakdownResponse price,
        Instant createdAt,
        Instant cancelledAt,
        Instant holdExpiresAt
) {

    public static BookingResponse fromEntity(Booking booking) {
        return new BookingResponse(
                booking.getBookingCode(),
                booking.getStatus(),
                booking.getPaymentMethod(),
                booking.getPaymentStatus(),
                booking.getCardLastFourDigits(),
                BookedHotel.fromEntity(booking.getHotel()),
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
                booking.getEstimatedArrivalTime(),
                PriceBreakdownResponse.fromBooking(booking),
                booking.getCreatedAt(),
                booking.getCancelledAt(),
                booking.getHoldExpiresAt()
        );
    }

    public record BookedHotel(
            Long id,
            String name,
            String slug,
            String addressLine,
            String district,
            String city,
            String thumbnailUrl,
            String contactPhone,
            LocalTime checkInTime,
            LocalTime checkOutTime
    ) {

        static BookedHotel fromEntity(Hotel hotel) {
            return new BookedHotel(
                    hotel.getId(),
                    hotel.getName(),
                    hotel.getSlug(),
                    hotel.getAddressLine(),
                    hotel.getDistrict(),
                    hotel.getCity(),
                    hotel.getThumbnailUrl(),
                    hotel.getContactPhone(),
                    hotel.getCheckInTime(),
                    hotel.getCheckOutTime()
            );
        }
    }
}
