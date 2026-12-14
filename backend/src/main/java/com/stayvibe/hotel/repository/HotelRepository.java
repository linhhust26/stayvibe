package com.stayvibe.hotel.repository;

import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.HotelStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface HotelRepository extends JpaRepository<Hotel, Long>, JpaSpecificationExecutor<Hotel> {

    List<Hotel> findAllByStatusAndFeaturedTrueOrderByAverageRatingDesc(HotelStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"roomTypes"})
    Optional<Hotel> findBySlugAndStatus(String slug, HotelStatus status);

    boolean existsByIdAndOwnerId(Long hotelId, Long ownerId);

    List<Hotel> findAllByOwnerIdOrderByNameAsc(Long ownerId);

    List<Hotel> findAllByStatusOrderByNameAsc(HotelStatus status);

    @Query("""
            select hotel.propertyType as propertyType, count(hotel) as hotelCount
            from Hotel hotel
            where hotel.status = :status
            group by hotel.propertyType
            """)
    List<PropertyTypeCountProjection> countGroupByPropertyType(HotelStatus status);
}
