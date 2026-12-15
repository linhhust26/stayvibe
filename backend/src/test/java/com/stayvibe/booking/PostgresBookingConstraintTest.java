package com.stayvibe.booking;

import com.stayvibe.booking.entity.PaymentMethod;
import com.stayvibe.booking.service.BookingService;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.hotel.repository.RoomTypeRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "STAYVIBE_PG_TEST", matches = "true")
class PostgresBookingConstraintTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired BookingService bookingService;
    @Autowired HotelRepository hotels;
    @Autowired RoomTypeRepository roomTypes;
    @Autowired Clock clock;

    @Test
    @Transactional
    void databaseRejectsOverlappingActiveAllocationsButAllowsAdjacentStays() {
        long type = BookingTestFixtures.findCheapestRoomTypeId(hotels, roomTypes, "may-homestay-sa-pa");
        LocalDate start = LocalDate.now(clock).plusDays(340);
        LocalDate edge = start.plusDays(1);
        String first = bookingService.createBooking(BookingTestFixtures.bookingRequest(type, start, edge,
                1, PaymentMethod.PAY_AT_HOTEL, null), null).bookingCode();
        String second = bookingService.createBooking(BookingTestFixtures.bookingRequest(type, edge, edge.plusDays(1),
                1, PaymentMethod.PAY_AT_HOTEL, null), null).bookingCode();

        assertThat(jdbc.queryForObject("""
                select count(distinct r.room_id) from booking_rooms r join bookings b on b.id = r.booking_id
                where b.booking_code in (?, ?)
                """, Integer.class, first, second)).isEqualTo(1);
        assertThatThrownBy(() -> jdbc.update("""
                update booking_rooms set check_in_date = ?
                where booking_id = (select id from bookings where booking_code = ?)
                """, start, second)).isInstanceOf(DataIntegrityViolationException.class)
                .hasStackTraceContaining("exclude_booking_rooms_overlapping_stay");
    }
}
