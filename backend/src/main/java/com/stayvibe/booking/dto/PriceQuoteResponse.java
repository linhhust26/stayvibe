package com.stayvibe.booking.dto;

import java.time.LocalDate;

public record PriceQuoteResponse(
        Long hotelId,
        Long roomTypeId,
        String roomTypeName,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        int availableRooms,
        PriceBreakdownResponse price
) {
}
