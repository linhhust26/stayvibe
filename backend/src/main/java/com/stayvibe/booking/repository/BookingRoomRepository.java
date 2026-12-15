package com.stayvibe.booking.repository;

import com.stayvibe.booking.entity.BookingRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;

public interface BookingRoomRepository extends JpaRepository<BookingRoom, Long> {

    boolean existsByRoomIdAndActiveTrueAndCheckOutDateGreaterThan(Long roomId, java.time.LocalDate today);

    /**
     * Số cặp phòng bị gán chồng lấn – dùng trong test để khẳng định không có overbooking.
     */
    @Query("""
            select count(first) from BookingRoom first, BookingRoom second
            where first.room = second.room
              and first.id < second.id
              and first.active = true and second.active = true
              and first.checkInDate < second.checkOutDate
              and first.checkOutDate > second.checkInDate
              and first.checkInDate < :rangeEnd and first.checkOutDate > :rangeStart
            """)
    long countOverlappingAssignments(LocalDate rangeStart, LocalDate rangeEnd);
}
