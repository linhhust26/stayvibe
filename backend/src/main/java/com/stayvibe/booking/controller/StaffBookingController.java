package com.stayvibe.booking.controller;

import com.stayvibe.booking.dto.BookingResponse;
import com.stayvibe.booking.dto.BookingOperationsMetrics;
import com.stayvibe.booking.entity.BookingStatus;
import com.stayvibe.common.dto.PageResponse;
import org.springframework.web.bind.annotation.RequestParam;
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

    @GetMapping("/hotels/{hotelId}/bookings/search")
    @PreAuthorize("@hotelAccessPolicy.canOperate(authentication, #hotelId)")
    public PageResponse<BookingResponse> searchBookings(@PathVariable Long hotelId,
            @RequestParam(required = false) BookingStatus status, @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "12") int size) {
        return bookingService.searchOperationsBookings(hotelId, status, q, page, size);
    }

    @GetMapping("/hotels/{hotelId}/booking-metrics")
    @PreAuthorize("@hotelAccessPolicy.canOperate(authentication, #hotelId)")
    public BookingOperationsMetrics getMetrics(@PathVariable Long hotelId) {
        return bookingService.getOperationsMetrics(hotelId);
    }

    @PostMapping("/bookings/{bookingCode}/stay-status")
    public BookingResponse changeStayStatus(@PathVariable String bookingCode, @RequestParam BookingStatus status,
                                            Authentication authentication) {
        return bookingService.changeStayStatus(bookingCode, status, authentication);
    }

    @PostMapping("/bookings/{bookingCode}/confirm-payment")
    @PreAuthorize("hasAnyRole('STAFF', 'VENDOR', 'ADMIN')")
    public BookingResponse confirmBankTransfer(@PathVariable String bookingCode, Authentication authentication) {
        return bookingService.confirmBankTransfer(bookingCode, authentication);
    }
}
