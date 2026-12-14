package com.stayvibe.booking.dto;

import java.time.LocalDate;
import java.util.List;

public record HotelAvailabilityResponse(
        Long hotelId,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        int numberOfNights,
        int adults,
        int children,
        List<RoomTypeAvailabilityResponse> roomTypes
) {
}
