package com.stayvibe.hotel.service;

import com.stayvibe.common.dto.PageResponse;
import com.stayvibe.common.exception.ResourceNotFoundException;
import com.stayvibe.hotel.dto.HotelDetailResponse;
import com.stayvibe.hotel.dto.HotelSearchRequest;
import com.stayvibe.hotel.dto.HotelSummaryResponse;
import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.HotelStatus;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.hotel.specification.HotelSpecifications;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class HotelService {

    private static final int MAXIMUM_FEATURED_LIMIT = 24;

    private final HotelRepository hotelRepository;

    public PageResponse<HotelSummaryResponse> searchHotels(HotelSearchRequest request) {
        Pageable pageable = PageRequest.of(
                request.pageOrDefault(),
                request.sizeOrDefault(),
                request.sortOptionOrDefault().toSort()
        );
        Page<Hotel> hotelPage = hotelRepository.findAll(HotelSpecifications.fromSearchRequest(request), pageable);
        return PageResponse.from(hotelPage, HotelSummaryResponse::fromEntity);
    }

    public List<HotelSummaryResponse> getFeaturedHotels(int limit) {
        int safeLimit = Math.clamp(limit, 1, MAXIMUM_FEATURED_LIMIT);
        return hotelRepository
                .findAllByStatusAndFeaturedTrueOrderByAverageRatingDesc(HotelStatus.ACTIVE, PageRequest.of(0, safeLimit))
                .stream()
                .map(HotelSummaryResponse::fromEntity)
                .toList();
    }

    public HotelDetailResponse getHotelBySlug(String slug) {
        Hotel hotel = hotelRepository.findBySlugAndStatus(slug, HotelStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("khách sạn", "slug", slug));
        return HotelDetailResponse.fromEntity(hotel);
    }
}
