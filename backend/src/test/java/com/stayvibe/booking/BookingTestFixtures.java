package com.stayvibe.booking;

import com.stayvibe.booking.dto.CreateBookingRequest;
import com.stayvibe.booking.dto.CreateBookingRequest.CardInformation;
import com.stayvibe.booking.dto.CreateBookingRequest.GuestInformation;
import com.stayvibe.booking.entity.PaymentMethod;
import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.RoomType;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.hotel.repository.RoomTypeRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.time.LocalDate;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;

final class BookingTestFixtures {

    private BookingTestFixtures() {
    }

    static Long findHotelIdBySlug(HotelRepository hotelRepository, String slug) {
        return hotelRepository.findAll().stream()
                .filter(hotel -> hotel.getSlug().equals(slug))
                .map(Hotel::getId)
                .findFirst()
                .orElseThrow();
    }

    /**
     * Loại phòng rẻ nhất của khách sạn (Phòng Superior – 4 phòng vật lý, tối đa 2 người lớn).
     */
    static Long findCheapestRoomTypeId(HotelRepository hotelRepository, RoomTypeRepository roomTypeRepository, String slug) {
        return roomTypeRepository
                .findAllByHotelIdAndActiveTrueOrderByBasePriceAsc(findHotelIdBySlug(hotelRepository, slug))
                .stream()
                .map(RoomType::getId)
                .findFirst()
                .orElseThrow();
    }

    /**
     * Giả lập access token Keycloak đã được Resource Server xác thực (không cần Keycloak thật khi test).
     */
    static RequestPostProcessor keycloakUser(String subject, String email, String... roles) {
        SimpleGrantedAuthority[] authorities = java.util.Arrays.stream(roles)
                .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                .toArray(SimpleGrantedAuthority[]::new);
        return jwt()
                .jwt(token -> token
                        .subject(subject)
                        .claim("email", email)
                        .claim("email_verified", true)
                        .claim("name", "Người dùng " + email)
                        .claim("preferred_username", email))
                .authorities(authorities);
    }

    static RequestPostProcessor customer(String subject, String email) {
        return keycloakUser(subject, email, "CUSTOMER");
    }

    static CreateBookingRequest bookingRequest(
            Long roomTypeId,
            LocalDate checkInDate,
            LocalDate checkOutDate,
            int numberOfRooms,
            PaymentMethod paymentMethod,
            String cardLastFourDigits
    ) {
        return new CreateBookingRequest(
                UUID.randomUUID().toString(),
                roomTypeId,
                checkInDate,
                checkOutDate,
                numberOfRooms,
                numberOfRooms,
                0,
                new GuestInformation("Nguyễn Văn Test", "test@stayvibe.vn", "0901234567"),
                null,
                "14:00",
                paymentMethod,
                cardLastFourDigits == null ? null : new CardInformation("NGUYEN VAN TEST", cardLastFourDigits)
        );
    }
}
