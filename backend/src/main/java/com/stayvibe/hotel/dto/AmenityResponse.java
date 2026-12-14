package com.stayvibe.hotel.dto;

import com.stayvibe.hotel.entity.Amenity;
import com.stayvibe.hotel.entity.AmenityCategory;

public record AmenityResponse(
        String code,
        String name,
        String iconName,
        AmenityCategory category
) {

    public static AmenityResponse fromEntity(Amenity amenity) {
        return new AmenityResponse(amenity.getCode(), amenity.getName(), amenity.getIconName(), amenity.getCategory());
    }
}
