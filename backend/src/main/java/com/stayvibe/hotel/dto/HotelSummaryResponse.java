package com.stayvibe.hotel.dto;

import com.stayvibe.hotel.entity.Amenity;
import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.PropertyType;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

public record HotelSummaryResponse(
        Long id,
        String name,
        String slug,
        PropertyType propertyType,
        String propertyTypeDisplayName,
        Integer starRating,
        String addressLine,
        String district,
        String city,
        String thumbnailUrl,
        List<String> imageUrls,
        BigDecimal averageRating,
        Integer reviewCount,
        BigDecimal lowestNightlyPrice,
        boolean featured,
        List<AmenityResponse> amenities
) {

    public static HotelSummaryResponse fromEntity(Hotel hotel) {
        return new HotelSummaryResponse(
                hotel.getId(),
                hotel.getName(),
                hotel.getSlug(),
                hotel.getPropertyType(),
                hotel.getPropertyType().getDisplayName(),
                hotel.getStarRating(),
                hotel.getAddressLine(),
                hotel.getDistrict(),
                hotel.getCity(),
                hotel.getThumbnailUrl(),
                List.copyOf(hotel.getImageUrls()),
                hotel.getAverageRating(),
                hotel.getReviewCount(),
                hotel.getLowestNightlyPrice(),
                hotel.isFeatured(),
                hotel.getAmenities().stream()
                        .sorted(Comparator.comparing(Amenity::getName))
                        .map(AmenityResponse::fromEntity)
                        .toList()
        );
    }
}
