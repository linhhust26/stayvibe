package com.stayvibe.hotel.dto;

import com.stayvibe.hotel.entity.PropertyType;

public record PropertyTypeResponse(
        PropertyType code,
        String displayName,
        long hotelCount
) {
}
