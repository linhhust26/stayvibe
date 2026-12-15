package com.stayvibe.review.dto;

import com.stayvibe.review.entity.TravelerType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateReviewRequest(
        @Min(1) @Max(10) int overallRating,
        @Min(1) @Max(10) int cleanlinessRating,
        @Min(1) @Max(10) int locationRating,
        @Min(1) @Max(10) int serviceRating,
        @Min(1) @Max(10) int valueRating,
        @NotNull TravelerType travelerType,
        @NotBlank @Size(max = 150) String title,
        @NotBlank @Size(max = 3000) String content
) {}
