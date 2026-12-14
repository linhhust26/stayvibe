package com.stayvibe.hotel.controller;

import com.stayvibe.common.dto.PageResponse;
import com.stayvibe.hotel.dto.HotelDetailResponse;
import com.stayvibe.hotel.dto.HotelSearchRequest;
import com.stayvibe.hotel.dto.HotelSummaryResponse;
import com.stayvibe.hotel.service.HotelService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/hotels")
@RequiredArgsConstructor
public class HotelController {

    private final HotelService hotelService;

    @GetMapping("/search")
    public PageResponse<HotelSummaryResponse> searchHotels(@Valid HotelSearchRequest request) {
        return hotelService.searchHotels(request);
    }

    @GetMapping("/featured")
    public List<HotelSummaryResponse> getFeaturedHotels(@RequestParam(defaultValue = "8") int limit) {
        return hotelService.getFeaturedHotels(limit);
    }

    @GetMapping("/{slug}")
    public HotelDetailResponse getHotelBySlug(@PathVariable String slug) {
        return hotelService.getHotelBySlug(slug);
    }
}
