package com.stayvibe.booking.dto;

import com.stayvibe.hotel.entity.BedType;

import java.math.BigDecimal;
import java.util.List;

/**
 * Tình trạng còn phòng của một loại phòng cho khoảng ngày yêu cầu.
 * {@code pricePerRoom} là tổng chi phí cả kỳ lưu trú cho MỘT phòng (đã gồm thuế phí).
 */
public record RoomTypeAvailabilityResponse(
        Long roomTypeId,
        String name,
        String description,
        BedType bedType,
        Integer bedCount,
        BigDecimal areaSquareMeters,
        Integer maxAdults,
        Integer maxChildren,
        List<String> imageUrls,
        int availableRooms,
        int totalRooms,
        int minimumRoomsForGuests,
        PriceBreakdownResponse pricePerRoom
) {
}
