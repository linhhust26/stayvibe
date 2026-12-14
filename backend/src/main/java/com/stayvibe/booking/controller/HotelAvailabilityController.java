package com.stayvibe.booking.controller;

import com.stayvibe.booking.dto.HotelAvailabilityResponse;
import com.stayvibe.booking.service.AvailabilityService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/hotels/{hotelId}/availability")
@RequiredArgsConstructor
public class HotelAvailabilityController {

    private final AvailabilityService availabilityService;

     //Kho phòng trống theo khoảng ngày:

    @GetMapping
    public HotelAvailabilityResponse getAvailability(
            @PathVariable Long hotelId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkInDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOutDate,
            @RequestParam(defaultValue = "2") @Min(1) @Max(30) int adults,
            @RequestParam(defaultValue = "0") @Min(0) @Max(20) int children
    ) {
        return availabilityService.getHotelAvailability(hotelId, checkInDate, checkOutDate, adults, children);
    }
}
