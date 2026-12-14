package com.stayvibe.hotel.dto;

import org.springframework.data.domain.Sort;

public enum HotelSortOption {
    RECOMMENDED(Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("averageRating"), Sort.Order.desc("reviewCount"))),
    PRICE_ASCENDING(Sort.by(Sort.Order.asc("lowestNightlyPrice").nullsLast())),
    PRICE_DESCENDING(Sort.by(Sort.Order.desc("lowestNightlyPrice").nullsLast())),
    RATING_DESCENDING(Sort.by(Sort.Order.desc("averageRating"), Sort.Order.desc("reviewCount"))),
    STAR_RATING_DESCENDING(Sort.by(Sort.Order.desc("starRating"), Sort.Order.desc("averageRating")));

    private final Sort sort;

    HotelSortOption(Sort sort) {
        this.sort = sort;
    }

    public Sort toSort() {
        return sort.and(Sort.by(Sort.Order.asc("id")));
    }
}
