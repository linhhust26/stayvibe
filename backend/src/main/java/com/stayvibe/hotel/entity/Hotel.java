package com.stayvibe.hotel.entity;

import com.stayvibe.common.entity.BaseEntity;
import com.stayvibe.user.entity.User;
import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Một khách sạn tương ứng với một chi nhánh trong chuỗi của vendor.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "hotels",
        indexes = {
                @Index(name = "index_hotels_city", columnList = "city"),
                @Index(name = "index_hotels_status", columnList = "status"),
                @Index(name = "index_hotels_owner_id", columnList = "owner_id"),
                @Index(name = "index_hotels_lowest_nightly_price", columnList = "lowest_nightly_price")
        }
)
public class Hotel extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(name = "name", nullable = false, length = 200)
    private String name;

    @Column(name = "slug", nullable = false, unique = true, length = 220)
    private String slug;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "property_type", nullable = false, length = 20)
    private PropertyType propertyType;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private HotelStatus status = HotelStatus.DRAFT;

    @Column(name = "moderation_reason", length = 500)
    private String moderationReason;

    @Column(name = "star_rating", nullable = false)
    private Integer starRating;

    @Column(name = "address_line", nullable = false, length = 255)
    private String addressLine;

    @Column(name = "district", length = 100)
    private String district;

    @Column(name = "city", nullable = false, length = 100)
    private String city;

    @Builder.Default
    @Column(name = "country", nullable = false, length = 100)
    private String country = "Việt Nam";

    @Column(name = "latitude", precision = 10, scale = 7)
    private BigDecimal latitude;

    @Column(name = "longitude", precision = 10, scale = 7)
    private BigDecimal longitude;

    @Column(name = "contact_phone", length = 20)
    private String contactPhone;

    @Column(name = "contact_email", length = 255)
    private String contactEmail;

    @Builder.Default
    @Column(name = "check_in_time", nullable = false)
    private LocalTime checkInTime = LocalTime.of(14, 0);

    @Builder.Default
    @Column(name = "check_out_time", nullable = false)
    private LocalTime checkOutTime = LocalTime.of(12, 0);

    @Column(name = "thumbnail_url", length = 500)
    private String thumbnailUrl;

    @Builder.Default
    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "hotel_images", joinColumns = @JoinColumn(name = "hotel_id"))
    @OrderColumn(name = "display_order")
    @Column(name = "image_url", nullable = false, length = 500)
    private List<String> imageUrls = new ArrayList<>();

    @Builder.Default
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "hotel_amenities",
            joinColumns = @JoinColumn(name = "hotel_id"),
            inverseJoinColumns = @JoinColumn(name = "amenity_id")
    )
    private Set<Amenity> amenities = new HashSet<>();

    /**
     * Điểm đánh giá trung bình theo thang 10 (giống Agoda/Booking).
     */
    @Builder.Default
    @Column(name = "average_rating", nullable = false, precision = 3, scale = 1)
    private BigDecimal averageRating = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "review_count", nullable = false)
    private Integer reviewCount = 0;

    /**
     * Giá thấp nhất/đêm trong các loại phòng đang mở bán. Được phi chuẩn hóa để
     * lọc và sắp xếp theo giá trên trang tìm kiếm mà không cần subquery.
     */
    @Column(name = "lowest_nightly_price", precision = 15, scale = 2)
    private BigDecimal lowestNightlyPrice;

    @Builder.Default
    @Column(name = "featured", nullable = false)
    private boolean featured = false;

    @Builder.Default
    @OneToMany(mappedBy = "hotel", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<RoomType> roomTypes = new ArrayList<>();

    public void addRoomType(RoomType roomType) {
        roomTypes.add(roomType);
        roomType.setHotel(this);
        recalculateLowestNightlyPrice();
    }

    public void removeRoomType(RoomType roomType) {
        roomTypes.remove(roomType);
        roomType.setHotel(null);
        recalculateLowestNightlyPrice();
    }

    public void recalculateLowestNightlyPrice() {
        this.lowestNightlyPrice = roomTypes.stream()
                .filter(RoomType::isActive)
                .map(RoomType::getBasePrice)
                .min(Comparator.naturalOrder())
                .orElse(null);
    }
}
