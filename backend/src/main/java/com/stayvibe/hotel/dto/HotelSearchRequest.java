package com.stayvibe.hotel.dto;

import com.stayvibe.hotel.entity.PropertyType;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.format.annotation.DateTimeFormat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Tham số tìm kiếm khách sạn, bind trực tiếp từ query string.
 * Ví dụ: /api/v1/hotels/search?destination=Đà Nẵng&adults=2&minimumPrice=500000&amenityCodes=POOL,SPA
 */
public record HotelSearchRequest(
        @Size(max = 100) String destination,

        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkInDate,

        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOutDate,

        @Min(1) @Max(30) Integer adults,

        @Min(0) @Max(20) Integer children,

        @DecimalMin("0") BigDecimal minimumPrice,

        @DecimalMin("0") BigDecimal maximumPrice,

        @DecimalMin("0") @DecimalMax("10") BigDecimal minimumRating,

        List<@Min(1) @Max(5) Integer> starRatings,

        List<PropertyType> propertyTypes,

        List<@Size(max = 50) String> amenityCodes,

        HotelSortOption sortBy,

        @Min(0) Integer page,

        @Min(1) @Max(50) Integer size
) {

    public int totalGuests() {
        int adultCount = adults == null ? 1 : adults;
        int childCount = children == null ? 0 : children;
        return adultCount + childCount;
    }

    public HotelSortOption sortOptionOrDefault() {
        return sortBy == null ? HotelSortOption.RECOMMENDED : sortBy;
    }

    public int pageOrDefault() {
        return page == null ? 0 : page;
    }

    public int sizeOrDefault() {
        return size == null ? 12 : size;
    }

    @AssertTrue(message = "Ngày trả phòng phải sau ngày nhận phòng")
    public boolean isDateRangeValid() {
        if (checkInDate == null || checkOutDate == null) {
            return true;
        }
        return checkOutDate.isAfter(checkInDate);
    }

    @AssertTrue(message = "Giá tối thiểu không được lớn hơn giá tối đa")
    public boolean isPriceRangeValid() {
        if (minimumPrice == null || maximumPrice == null) {
            return true;
        }
        return minimumPrice.compareTo(maximumPrice) <= 0;
    }
}
