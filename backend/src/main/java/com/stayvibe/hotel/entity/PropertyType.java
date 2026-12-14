package com.stayvibe.hotel.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum PropertyType {
    HOTEL("Khách sạn"),
    RESORT("Khu nghỉ dưỡng"),
    VILLA("Biệt thự"),
    APARTMENT("Căn hộ"),
    HOMESTAY("Homestay"),
    BOUTIQUE("Boutique");

    private final String displayName;
}
