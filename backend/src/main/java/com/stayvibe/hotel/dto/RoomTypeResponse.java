package com.stayvibe.hotel.dto;

import com.stayvibe.hotel.entity.BedType;
import com.stayvibe.hotel.entity.RoomType;

import java.math.BigDecimal;
import java.util.List;

public record RoomTypeResponse(
        Long id,
        String name,
        String description,
        BigDecimal basePrice,
        Integer maxAdults,
        Integer maxChildren,
        BedType bedType,
        Integer bedCount,
        BigDecimal areaSquareMeters,
        List<String> imageUrls
) {

    public static RoomTypeResponse fromEntity(RoomType roomType) {
        return new RoomTypeResponse(
                roomType.getId(),
                roomType.getName(),
                roomType.getDescription(),
                roomType.getBasePrice(),
                roomType.getMaxAdults(),
                roomType.getMaxChildren(),
                roomType.getBedType(),
                roomType.getBedCount(),
                roomType.getAreaSquareMeters(),
                List.copyOf(roomType.getImageUrls())
        );
    }
}
