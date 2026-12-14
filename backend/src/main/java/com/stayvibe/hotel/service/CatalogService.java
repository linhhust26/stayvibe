package com.stayvibe.hotel.service;

import com.stayvibe.hotel.dto.AmenityResponse;
import com.stayvibe.hotel.dto.PropertyTypeResponse;
import com.stayvibe.hotel.entity.HotelStatus;
import com.stayvibe.hotel.entity.PropertyType;
import com.stayvibe.hotel.repository.AmenityRepository;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.hotel.repository.PropertyTypeCountProjection;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CatalogService {

    private final HotelRepository hotelRepository;
    private final AmenityRepository amenityRepository;

    public List<PropertyTypeResponse> getPropertyTypes() {
        Map<PropertyType, Long> hotelCountByType = hotelRepository.countGroupByPropertyType(HotelStatus.ACTIVE)
                .stream()
                .collect(Collectors.toMap(
                        PropertyTypeCountProjection::getPropertyType,
                        PropertyTypeCountProjection::getHotelCount
                ));

        return Arrays.stream(PropertyType.values())
                .map(propertyType -> new PropertyTypeResponse(
                        propertyType,
                        propertyType.getDisplayName(),
                        hotelCountByType.getOrDefault(propertyType, 0L)
                ))
                .toList();
    }

    public List<AmenityResponse> getAmenities() {
        return amenityRepository.findAll(Sort.by("category", "name"))
                .stream()
                .map(AmenityResponse::fromEntity)
                .toList();
    }
}
