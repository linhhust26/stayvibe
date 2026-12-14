package com.stayvibe.hotel.repository;

import com.stayvibe.hotel.entity.PropertyType;

public interface PropertyTypeCountProjection {

    PropertyType getPropertyType();

    Long getHotelCount();
}
