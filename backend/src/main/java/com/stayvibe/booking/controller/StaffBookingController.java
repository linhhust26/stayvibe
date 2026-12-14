package com.stayvibe.booking.controller;

import com.stayvibe.booking.dto.BookingResponse;
import com.stayvibe.booking.service.BookingService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * API cho bộ phận Vận hành / Lễ tân. URL /api/v1/staff/** đã giới hạn STAFF/VENDOR/ADMIN ở SecurityConfiguration;
 * @PreAuthorize bổ sung kiểm tra theo dữ liệu: chỉ chi nhánh mà người gọi được vận hành.
 */
@RestController
@RequestMapping("/api/v1/staff")
@RequiredArgsConstructor
public class StaffBookingController {

    private final BookingService bookingService;

    @GetMapping("/hotels/{hotelId}/bookings")
    @PreAuthorize("hasAnyRole('STAFF', 'VENDOR', 'ADMIN') and @hotelAccessPolicy.canOperate(authentication, #hotelId)")
    public List<BookingResponse> getRecentBookings(@PathVariable Long hotelId) {
        return bookingService.getRecentBookingsOfHotel(hotelId);
    }

    @PostMapping("/bookings/{bookingCode}/confirm-payment")
    @PreAuthorize("hasAnyRole('STAFF', 'VENDOR', 'ADMIN')")
    public BookingResponse confirmBankTransfer(@PathVariable String bookingCode, Authentication authentication) {
        return bookingService.confirmBankTransfer(bookingCode, authentication);
    }
}
