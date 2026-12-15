package com.stayvibe.booking.controller;

import com.stayvibe.booking.dto.BookingResponse;
import com.stayvibe.booking.dto.BookingHistoryItem;
import com.stayvibe.booking.entity.BookingStatus;
import com.stayvibe.common.dto.PageResponse;
import com.stayvibe.booking.dto.CreateBookingRequest;
import com.stayvibe.booking.dto.PriceQuoteResponse;
import com.stayvibe.booking.service.AvailabilityService;
import com.stayvibe.booking.service.BookingService;
import com.stayvibe.security.AuthenticatedUser;
import com.stayvibe.user.entity.User;
import com.stayvibe.user.service.UserProvisioningService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;
    private final AvailabilityService availabilityService;
    private final UserProvisioningService userProvisioningService;

    /**
     * Đặt phòng – yêu cầu đồng thời:
     * <ol>
     *   <li><b>JWT hợp lệ từ Keycloak</b> với role CUSTOMER (SecurityConfiguration + @PreAuthorize);</li>
     *   <li><b>Pessimistic lock</b> trên loại phòng chống overbooking (BookingService);</li>
     *   <li><b>Event RabbitMQ</b> sau commit: email xác nhận, thông báo lễ tân, hẹn giờ hủy giữ chỗ.</li>
     * </ol>
     * Đồng bộ tài khoản chạy trong giao dịch riêng TRƯỚC khi khóa loại phòng để giữ giao dịch đặt phòng ngắn nhất.
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CUSTOMER')")
    public BookingResponse createBooking(@Valid @RequestBody CreateBookingRequest request, Authentication authentication) {
        User customer = userProvisioningService.ensureLinked(AuthenticatedUser.from(authentication));
        return bookingService.createBooking(request, customer.getId());
    }

    /**
     * Báo giá chính thức cho trang checkout (giá do backend tính, không tin giá từ client). Công khai.
     */
    @GetMapping("/quote")
    public PriceQuoteResponse getPriceQuote(
            @RequestParam Long roomTypeId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkInDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOutDate,
            @RequestParam(defaultValue = "1") int numberOfRooms
    ) {
        return availabilityService.getPriceQuote(roomTypeId, checkInDate, checkOutDate, numberOfRooms);
    }

    /**
     * Chỉ chủ đơn và nhân sự vận hành chi nhánh xem được (BookingAccessPolicy).
     */
    @GetMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public PageResponse<BookingHistoryItem> getCustomerBookings(
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            Authentication authentication
    ) {
        return bookingService.getCustomerBookings(authentication, status, page, size);
    }

    @GetMapping("/{bookingCode}")
    public BookingResponse getBooking(@PathVariable String bookingCode, Authentication authentication) {
        return bookingService.getBooking(bookingCode, authentication);
    }

    @PostMapping("/{bookingCode}/cancel")
    public BookingResponse cancelBooking(@PathVariable String bookingCode, Authentication authentication) {
        return bookingService.cancelBooking(bookingCode, authentication);
    }
}
