package com.stayvibe.hotel.controller;

import com.stayvibe.hotel.dto.AmenityResponse;
import com.stayvibe.hotel.dto.PropertyTypeResponse;
import com.stayvibe.hotel.service.CatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/catalog")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogService catalogService;

    @GetMapping("/property-types")
    public List<PropertyTypeResponse> getPropertyTypes() {
        return catalogService.getPropertyTypes();
    }

    @GetMapping("/amenities")
    public List<AmenityResponse> getAmenities() {
        return catalogService.getAmenities();
    }
}
