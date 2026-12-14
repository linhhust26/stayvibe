package com.stayvibe.review.entity;

import com.stayvibe.booking.entity.Booking;
import com.stayvibe.common.entity.BaseEntity;
import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Đánh giá của khách sau khi lưu trú, thang điểm 10. Liên kết tới booking (nếu có)
 * để chỉ khách đã thực sự ở mới được đánh giá – ràng buộc này áp dụng ở phase quản lý đơn.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "reviews",
        indexes = {
                @Index(name = "index_reviews_hotel_id_stayed_on", columnList = "hotel_id, stayed_on")
        }
)
public class Review extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "hotel_id", nullable = false)
    private Hotel hotel;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "author_id")
    private User author;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id", unique = true)
    private Booking booking;

    @Column(name = "author_display_name", nullable = false, length = 100)
    private String authorDisplayName;

    @Column(name = "author_country", length = 60)
    private String authorCountry;

    @Enumerated(EnumType.STRING)
    @Column(name = "traveler_type", nullable = false, length = 20)
    private TravelerType travelerType;

    @Column(name = "room_type_name", length = 150)
    private String roomTypeName;

    @Column(name = "stayed_on", nullable = false)
    private LocalDate stayedOn;

    @Column(name = "overall_rating", nullable = false, precision = 3, scale = 1)
    private BigDecimal overallRating;

    @Column(name = "cleanliness_rating", nullable = false)
    private Integer cleanlinessRating;

    @Column(name = "location_rating", nullable = false)
    private Integer locationRating;

    @Column(name = "service_rating", nullable = false)
    private Integer serviceRating;

    @Column(name = "value_rating", nullable = false)
    private Integer valueRating;

    @Column(name = "title", nullable = false, length = 150)
    private String title;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;
}
