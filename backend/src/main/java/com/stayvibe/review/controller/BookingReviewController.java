package com.stayvibe.review.controller;

import com.stayvibe.review.dto.CreateReviewRequest;
import com.stayvibe.review.dto.ReviewResponse;
import com.stayvibe.review.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/bookings/{bookingCode}/review")
@PreAuthorize("hasRole('CUSTOMER')")
@RequiredArgsConstructor
public class BookingReviewController {
    private final ReviewService reviewService;

    @GetMapping
    public ReviewService.ReviewEligibility getEligibility(@PathVariable String bookingCode, Authentication authentication) {
        return reviewService.getBookingEligibility(bookingCode, authentication);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponse create(@PathVariable String bookingCode, @Valid @RequestBody CreateReviewRequest request,
                                 Authentication authentication) {
        return reviewService.createBookingReview(bookingCode, request, authentication);
    }
}
