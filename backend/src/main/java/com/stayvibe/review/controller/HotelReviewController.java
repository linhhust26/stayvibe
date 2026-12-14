package com.stayvibe.review.controller;

import com.stayvibe.common.dto.PageResponse;
import com.stayvibe.review.dto.ReviewResponse;
import com.stayvibe.review.dto.ReviewSummaryResponse;
import com.stayvibe.review.service.ReviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/hotels/{hotelId}/reviews")
@RequiredArgsConstructor
public class HotelReviewController {

    private final ReviewService reviewService;

    @GetMapping
    public PageResponse<ReviewResponse> getReviews(
            @PathVariable Long hotelId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size
    ) {
        return reviewService.getHotelReviews(hotelId, page, size);
    }

    @GetMapping("/summary")
    public ReviewSummaryResponse getSummary(@PathVariable Long hotelId) {
        return reviewService.getHotelReviewSummary(hotelId);
    }
}
