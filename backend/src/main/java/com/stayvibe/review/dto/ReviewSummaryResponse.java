package com.stayvibe.review.dto;

import java.math.BigDecimal;
import java.util.List;

public record ReviewSummaryResponse(
        BigDecimal averageRating,
        int reviewCount,
        List<CategoryScore> categoryScores,
        List<RatingBucket> ratingDistribution
) {

    public record CategoryScore(String code, String label, BigDecimal score) {
    }

    /**
     * Một nhóm điểm, ví dụ "Tuyệt hảo 9+" – {@code percentage} tính trên số đánh giá chi tiết đang lưu.
     */
    public record RatingBucket(String label, BigDecimal minimumRating, long count, int percentage) {
    }
}
