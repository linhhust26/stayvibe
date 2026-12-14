package com.stayvibe.hotel.specification;

import com.stayvibe.hotel.dto.HotelSearchRequest;
import com.stayvibe.hotel.entity.Amenity;
import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.HotelStatus;
import com.stayvibe.hotel.entity.RoomType;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Locale;

/**
 * Tập các điều kiện lọc khách sạn có thể ghép nối. Điều kiện nào có tham số rỗng
 * sẽ trả về {@code null} và bị Spring Data bỏ qua.
 */
public final class HotelSpecifications {

    private HotelSpecifications() {
    }

    public static Specification<Hotel> fromSearchRequest(HotelSearchRequest request) {
        Specification<Hotel> specification = Specification.where(hasStatus(HotelStatus.ACTIVE))
                .and(matchesDestination(request.destination()))
                .and(hasLowestPriceAtLeast(request.minimumPrice()))
                .and(hasLowestPriceAtMost(request.maximumPrice()))
                .and(hasAverageRatingAtLeast(request.minimumRating()))
                .and(hasStarRatingIn(request.starRatings()))
                .and(hasPropertyTypeIn(request.propertyTypes()))
                .and(canAccommodateGuests(request.totalGuests()));

        if (request.amenityCodes() != null) {
            for (String amenityCode : request.amenityCodes()) {
                specification = specification.and(hasAmenity(amenityCode));
            }
        }
        return specification;
    }

    public static Specification<Hotel> hasStatus(HotelStatus status) {
        return (root, query, criteriaBuilder) -> criteriaBuilder.equal(root.get("status"), status);
    }

    /**
     * Tìm không phân biệt hoa thường trên tên khách sạn, thành phố và quận/huyện.
     */
    public static Specification<Hotel> matchesDestination(String destination) {
        if (destination == null || destination.isBlank()) {
            return null;
        }
        String pattern = "%" + destination.trim().toLowerCase(Locale.ROOT) + "%";
        return (root, query, criteriaBuilder) -> criteriaBuilder.or(
                criteriaBuilder.like(criteriaBuilder.lower(root.get("name")), pattern),
                criteriaBuilder.like(criteriaBuilder.lower(root.get("city")), pattern),
                criteriaBuilder.like(criteriaBuilder.lower(root.get("district")), pattern)
        );
    }

    public static Specification<Hotel> hasLowestPriceAtLeast(BigDecimal minimumPrice) {
        if (minimumPrice == null) {
            return null;
        }
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.greaterThanOrEqualTo(root.get("lowestNightlyPrice"), minimumPrice);
    }

    public static Specification<Hotel> hasLowestPriceAtMost(BigDecimal maximumPrice) {
        if (maximumPrice == null) {
            return null;
        }
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.lessThanOrEqualTo(root.get("lowestNightlyPrice"), maximumPrice);
    }

    public static Specification<Hotel> hasAverageRatingAtLeast(BigDecimal minimumRating) {
        if (minimumRating == null) {
            return null;
        }
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.greaterThanOrEqualTo(root.get("averageRating"), minimumRating);
    }

    public static Specification<Hotel> hasStarRatingIn(Collection<Integer> starRatings) {
        if (starRatings == null || starRatings.isEmpty()) {
            return null;
        }
        return (root, query, criteriaBuilder) -> root.get("starRating").in(starRatings);
    }

    public static Specification<Hotel> hasPropertyTypeIn(List<?> propertyTypes) {
        if (propertyTypes == null || propertyTypes.isEmpty()) {
            return null;
        }
        return (root, query, criteriaBuilder) -> root.get("propertyType").in(propertyTypes);
    }

    /**
     * Khách sạn phải có ít nhất một loại phòng đang mở bán chứa đủ số khách.
     */
    public static Specification<Hotel> canAccommodateGuests(int totalGuests) {
        if (totalGuests <= 1) {
            return null;
        }
        return (root, query, criteriaBuilder) -> {
            Subquery<Long> subquery = query.subquery(Long.class);
            Root<RoomType> roomTypeRoot = subquery.from(RoomType.class);
            subquery.select(roomTypeRoot.get("id"))
                    .where(
                            criteriaBuilder.equal(roomTypeRoot.get("hotel"), root),
                            criteriaBuilder.isTrue(roomTypeRoot.get("active")),
                            criteriaBuilder.greaterThanOrEqualTo(
                                    criteriaBuilder.sum(roomTypeRoot.get("maxAdults"), roomTypeRoot.get("maxChildren")),
                                    totalGuests
                            )
                    );
            return criteriaBuilder.exists(subquery);
        };
    }

    /**
     * Dùng EXISTS thay vì JOIN để tránh nhân bản dòng khi lọc nhiều tiện ích cùng lúc.
     */
    public static Specification<Hotel> hasAmenity(String amenityCode) {
        if (amenityCode == null || amenityCode.isBlank()) {
            return null;
        }
        return (root, query, criteriaBuilder) -> {
            Subquery<Long> subquery = query.subquery(Long.class);
            Root<Hotel> subqueryHotelRoot = subquery.from(Hotel.class);
            Join<Hotel, Amenity> amenityJoin = subqueryHotelRoot.join("amenities");
            subquery.select(subqueryHotelRoot.get("id"))
                    .where(
                            criteriaBuilder.equal(subqueryHotelRoot.get("id"), root.get("id")),
                            criteriaBuilder.equal(amenityJoin.get("code"), amenityCode.trim().toUpperCase(Locale.ROOT))
                    );
            return criteriaBuilder.exists(subquery);
        };
    }
}
