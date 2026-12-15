package com.stayvibe.review.service;

import com.stayvibe.common.dto.PageResponse;
import com.stayvibe.common.exception.BusinessRuleException;
import com.stayvibe.booking.entity.Booking;
import com.stayvibe.booking.entity.BookingStatus;
import com.stayvibe.booking.repository.BookingRepository;
import com.stayvibe.booking.service.BookingAccessPolicy;
import com.stayvibe.review.dto.CreateReviewRequest;
import com.stayvibe.review.entity.Review;
import org.springframework.security.core.Authentication;
import java.util.Locale;
import com.stayvibe.common.exception.ResourceNotFoundException;
import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.review.dto.ReviewResponse;
import com.stayvibe.review.dto.ReviewSummaryResponse;
import com.stayvibe.review.dto.ReviewSummaryResponse.CategoryScore;
import com.stayvibe.review.dto.ReviewSummaryResponse.RatingBucket;
import com.stayvibe.review.repository.CategoryScoreProjection;
import com.stayvibe.review.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReviewService {

    private static final int MAXIMUM_PAGE_SIZE = 20;

    /**
     * Các nhóm điểm theo thứ tự giảm dần; mỗi đánh giá rơi vào nhóm đầu tiên có ngưỡng ≤ điểm của nó.
     */
    private static final List<BucketDefinition> RATING_BUCKETS = List.of(
            new BucketDefinition("Tuyệt hảo 9+", new BigDecimal("9")),
            new BucketDefinition("Rất tốt 8+", new BigDecimal("8")),
            new BucketDefinition("Tốt 7+", new BigDecimal("7")),
            new BucketDefinition("Trung bình 5+", new BigDecimal("5")),
            new BucketDefinition("Kém", BigDecimal.ZERO)
    );

    private final ReviewRepository reviewRepository;
    private final HotelRepository hotelRepository;

    private final BookingRepository bookingRepository;
    private final BookingAccessPolicy bookingAccessPolicy;

    public ReviewEligibility getBookingEligibility(String code, Authentication authentication) {
        Booking booking = bookingRepository.findByBookingCode(normalizeCode(code))
                .filter(found -> bookingAccessPolicy.isOwner(authentication, found))
                .orElseThrow(() -> new ResourceNotFoundException("đơn đặt phòng", "mã", code));
        boolean submitted = reviewRepository.existsByBookingId(booking.getId());
        return new ReviewEligibility(booking.getStatus() == BookingStatus.CHECKED_OUT && !submitted, submitted);
    }

    @Transactional
    public ReviewResponse createBookingReview(String code, CreateReviewRequest request, Authentication authentication) {
        Booking booking = bookingRepository.findByBookingCodeForUpdate(normalizeCode(code))
                .filter(found -> bookingAccessPolicy.isOwner(authentication, found))
                .orElseThrow(() -> new ResourceNotFoundException("đơn đặt phòng", "mã", code));
        if (booking.getStatus() != BookingStatus.CHECKED_OUT) {
            throw new BusinessRuleException("STAY_NOT_COMPLETED", "Bạn chỉ có thể đánh giá sau khi trả phòng");
        }
        if (reviewRepository.existsByBookingId(booking.getId())) {
            throw new BusinessRuleException("REVIEW_ALREADY_SUBMITTED", "Đơn đặt phòng này đã được đánh giá");
        }

        Hotel hotel = hotelRepository.findByIdForUpdate(booking.getHotel().getId()).orElseThrow();
        String guestName = booking.getGuestFullName();
        Review saved = reviewRepository.saveAndFlush(Review.builder()
                .hotel(hotel).booking(booking).author(booking.getCustomer())
                .authorDisplayName(guestName.substring(0, Math.min(guestName.length(), 100)))
                .travelerType(request.travelerType()).roomTypeName(booking.getRoomType().getName())
                .stayedOn(booking.getCheckOutDate()).overallRating(BigDecimal.valueOf(request.overallRating()))
                .cleanlinessRating(request.cleanlinessRating()).locationRating(request.locationRating())
                .serviceRating(request.serviceRating()).valueRating(request.valueRating())
                .title(request.title().trim()).content(request.content().trim())
                .build());
        hotel.setAverageRating(toScore(reviewRepository.averageOverallRating(hotel.getId())));
        hotel.setReviewCount(Math.toIntExact(reviewRepository.countByHotelId(hotel.getId())));
        return ReviewResponse.fromEntity(saved);
    }

    private static String normalizeCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }

    public record ReviewEligibility(boolean eligible, boolean submitted) { }

    public PageResponse<ReviewResponse> getHotelReviews(Long hotelId, int page, int size) {
        ensureHotelExists(hotelId);
        PageRequest pageRequest = PageRequest.of(
                Math.max(page, 0),
                Math.clamp(size, 1, MAXIMUM_PAGE_SIZE),
                Sort.by(Sort.Order.desc("stayedOn"), Sort.Order.desc("id"))
        );
        return PageResponse.from(reviewRepository.findAllByHotelId(hotelId, pageRequest), ReviewResponse::fromEntity);
    }

    public ReviewSummaryResponse getHotelReviewSummary(Long hotelId) {
        Hotel hotel = ensureHotelExists(hotelId);
        CategoryScoreProjection categoryScores = reviewRepository.averageCategoryScores(hotelId);
        List<BigDecimal> overallRatings = reviewRepository.findOverallRatingsByHotelId(hotelId);

        List<CategoryScore> categoryScoreList = List.of(
                new CategoryScore("CLEANLINESS", "Sạch sẽ", toScore(categoryScores.getCleanliness())),
                new CategoryScore("LOCATION", "Vị trí", toScore(categoryScores.getLocation())),
                new CategoryScore("SERVICE", "Dịch vụ", toScore(categoryScores.getService())),
                new CategoryScore("VALUE", "Đáng giá tiền", toScore(categoryScores.getValueForMoney()))
        );

        return new ReviewSummaryResponse(
                hotel.getAverageRating(),
                hotel.getReviewCount(),
                categoryScoreList,
                buildDistribution(overallRatings)
        );
    }

    private Hotel ensureHotelExists(Long hotelId) {
        return hotelRepository.findById(hotelId)
                .orElseThrow(() -> new ResourceNotFoundException("khách sạn", "id", hotelId));
    }

    private static List<RatingBucket> buildDistribution(List<BigDecimal> overallRatings) {
        long[] bucketCounts = new long[RATING_BUCKETS.size()];
        for (BigDecimal overallRating : overallRatings) {
            for (int bucketIndex = 0; bucketIndex < RATING_BUCKETS.size(); bucketIndex++) {
                if (overallRating.compareTo(RATING_BUCKETS.get(bucketIndex).minimumRating()) >= 0) {
                    bucketCounts[bucketIndex]++;
                    break;
                }
            }
        }

        List<RatingBucket> distribution = new ArrayList<>();
        for (int bucketIndex = 0; bucketIndex < RATING_BUCKETS.size(); bucketIndex++) {
            BucketDefinition bucketDefinition = RATING_BUCKETS.get(bucketIndex);
            int percentage = overallRatings.isEmpty()
                    ? 0
                    : (int) Math.round(bucketCounts[bucketIndex] * 100.0 / overallRatings.size());
            distribution.add(new RatingBucket(
                    bucketDefinition.label(), bucketDefinition.minimumRating(), bucketCounts[bucketIndex], percentage));
        }
        return distribution;
    }

    private static BigDecimal toScore(Double averageScore) {
        return averageScore == null
                ? BigDecimal.ZERO
                : BigDecimal.valueOf(averageScore).setScale(1, RoundingMode.HALF_UP);
    }

    private record BucketDefinition(String label, BigDecimal minimumRating) {
    }
}
