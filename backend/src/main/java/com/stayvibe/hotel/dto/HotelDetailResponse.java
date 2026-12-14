package com.stayvibe.hotel.dto;

import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.RoomType;

import java.time.LocalTime;
import java.util.Comparator;
import java.util.List;

public record HotelDetailResponse(
        HotelSummaryResponse summary,
        String description,
        LocalTime checkInTime,
        LocalTime checkOutTime,
        List<RoomTypeResponse> roomTypes
) {

    public static HotelDetailResponse fromEntity(Hotel hotel) {
        return new HotelDetailResponse(
                HotelSummaryResponse.fromEntity(hotel),
                hotel.getDescription(),
                hotel.getCheckInTime(),
                hotel.getCheckOutTime(),
                hotel.getRoomTypes().stream()
                        .filter(RoomType::isActive)
                        .sorted(Comparator.comparing(RoomType::getBasePrice))
                        .map(RoomTypeResponse::fromEntity)
                        .toList()
        );
    }
}
