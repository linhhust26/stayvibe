package com.stayvibe.hotel.repository;

import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.HotelStatus;
import com.stayvibe.management.PortfolioMetricsService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Optional;

public interface HotelRepository extends JpaRepository<Hotel, Long>, JpaSpecificationExecutor<Hotel> {

    List<Hotel> findAllByStatusAndFeaturedTrueOrderByAverageRatingDesc(HotelStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"roomTypes"})
    Optional<Hotel> findBySlugAndStatus(String slug, HotelStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select hotel from Hotel hotel where hotel.id = :hotelId")
    Optional<Hotel> findByIdForUpdate(Long hotelId);

    @Query("""
            select new com.stayvibe.management.PortfolioMetricsService$HotelCount(hotel.status, count(hotel))
            from Hotel hotel where (:ownerId is null or hotel.owner.id = :ownerId) group by hotel.status
            """)
    List<PortfolioMetricsService.HotelCount> countPortfolioStatuses(Long ownerId);

    @Query("select hotel from Hotel hotel where (:status is null or hotel.status = :status)")
    Page<Hotel> findForModeration(HotelStatus status, Pageable pageable);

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
