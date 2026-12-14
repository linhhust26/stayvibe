package com.stayvibe.hotel.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.lessThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HotelControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void searchWithoutFiltersReturnsAllActiveHotels() throws Exception {
        mockMvc.perform(get("/api/v1/hotels/search").param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(16)))
                .andExpect(jsonPath("$.content[0].featured", is(true)));
    }

    @Test
    void searchFiltersByDestinationIgnoringCase() throws Exception {
        mockMvc.perform(get("/api/v1/hotels/search").param("destination", "đà nẵng"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(2)))
                .andExpect(jsonPath("$.content[*].city", everyItem(is("Đà Nẵng"))));
    }

    @Test
    void searchFiltersByPriceRangeAndSortsAscending() throws Exception {
        mockMvc.perform(get("/api/v1/hotels/search")
                        .param("minimumPrice", "1000000")
                        .param("maximumPrice", "2000000")
                        .param("sortBy", "PRICE_ASCENDING"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].lowestNightlyPrice", everyItem(greaterThanOrEqualTo(1_000_000.0))))
                .andExpect(jsonPath("$.content[*].lowestNightlyPrice", everyItem(lessThanOrEqualTo(2_000_000.0))))
                .andExpect(jsonPath("$.content[0].lowestNightlyPrice", is(1_050_000.0)));
    }

    @Test
    void searchRequiresAllSelectedAmenities() throws Exception {
        mockMvc.perform(get("/api/v1/hotels/search")
                        .param("amenityCodes", "POOL", "BEACHFRONT", "SPA"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(3)));
    }

    @Test
    void searchFiltersByMinimumRatingAndGuests() throws Exception {
        mockMvc.perform(get("/api/v1/hotels/search")
                        .param("minimumRating", "9.0")
                        .param("adults", "4")
                        .param("children", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].averageRating", everyItem(greaterThanOrEqualTo(9.0))))
                .andExpect(jsonPath("$.totalElements", greaterThan(0)));
    }

    @Test
    void searchRejectsCheckOutBeforeCheckIn() throws Exception {
        mockMvc.perform(get("/api/v1/hotels/search")
                        .param("checkInDate", "2026-12-10")
                        .param("checkOutDate", "2026-12-08"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void featuredEndpointReturnsOnlyFeaturedHotels() throws Exception {
        mockMvc.perform(get("/api/v1/hotels/featured").param("limit", "4"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(4)))
                .andExpect(jsonPath("$[*].featured", everyItem(is(true))));
    }

    @Test
    void hotelDetailReturnsRoomTypesAndUnknownSlugReturnsNotFound() throws Exception {
        mockMvc.perform(get("/api/v1/hotels/lotus-grand-ha-noi"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roomTypes", hasSize(3)));
        mockMvc.perform(get("/api/v1/hotels/khong-ton-tai"))
                .andExpect(status().isNotFound());
    }

    @Test
    void catalogEndpointsReturnPropertyTypesAndAmenities() throws Exception {
        mockMvc.perform(get("/api/v1/catalog/property-types"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[*].code", hasItem("RESORT")));
        mockMvc.perform(get("/api/v1/catalog/amenities"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(15)));
    }
}
