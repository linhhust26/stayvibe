package com.stayvibe.review.dto;

import com.stayvibe.review.entity.Review;
import com.stayvibe.review.entity.TravelerType;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ReviewResponse(
        Long id,
        String authorDisplayName,
        String authorCountry,
        TravelerType travelerType,
        String travelerTypeDisplayName,
        String roomTypeName,
        LocalDate stayedOn,
        BigDecimal overallRating,
        String title,
        String content
) {

    public static ReviewResponse fromEntity(Review review) {
        return new ReviewResponse(
                review.getId(),
                review.getAuthorDisplayName(),
                review.getAuthorCountry(),
                review.getTravelerType(),
                review.getTravelerType().getDisplayName(),
                review.getRoomTypeName(),
                review.getStayedOn(),
                review.getOverallRating(),
                review.getTitle(),
                review.getContent()
        );
    }
}
