package com.stayvibe.review.repository;

import com.stayvibe.review.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    boolean existsByBookingId(Long bookingId);

    long countByHotelId(Long hotelId);

    @Query("select avg(review.overallRating) from Review review where review.hotel.id = :hotelId")
    Double averageOverallRating(Long hotelId);

    Page<Review> findAllByHotelId(Long hotelId, Pageable pageable);

    @Query("""
            select avg(review.cleanlinessRating) as cleanliness,
                   avg(review.locationRating) as location,
                   avg(review.serviceRating) as service,
                   avg(review.valueRating) as valueForMoney,
                   count(review) as reviewCount
            from Review review
            where review.hotel.id = :hotelId
            """)
    CategoryScoreProjection averageCategoryScores(Long hotelId);

    @Query("select review.overallRating from Review review where review.hotel.id = :hotelId")
    List<BigDecimal> findOverallRatingsByHotelId(Long hotelId);
}
