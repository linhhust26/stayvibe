package com.stayvibe.management;

import com.stayvibe.booking.dto.BookingResponse;
import com.stayvibe.booking.entity.BookingStatus;
import com.stayvibe.booking.service.BookingService;
import com.stayvibe.common.dto.PageResponse;
import com.stayvibe.hotel.entity.HotelStatus;
import com.stayvibe.user.entity.UserRole;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import static com.stayvibe.management.PropertyManagementModels.*;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {
    private final AdminManagementService service;
    private final PortfolioMetricsService metrics;
    private final BookingService bookingService;

    @GetMapping("/dashboard")
    public PortfolioMetricsService.PortfolioMetrics dashboard() { return metrics.forAdmin(); }

    @GetMapping("/branches")
    public List<AdminManagementService.Branch> branches() { return service.branches(); }

    @GetMapping("/hotels")
    public PageResponse<HotelView> hotels(@RequestParam(required = false) HotelStatus status, @RequestParam(defaultValue = "0") int page) {
        return service.hotels(status, page);
    }

    @GetMapping("/hotels/{id}")
    public HotelView hotel(@PathVariable long id) { return service.hotel(id); }

    @PostMapping("/hotels/{id}/moderation")
    public HotelView moderate(@PathVariable long id, @Valid @RequestBody ModerationInput form) { return service.moderate(id, form); }

    @GetMapping("/users")
    public PageResponse<UserView> users(@RequestParam(required = false) UserRole role,
                                         @RequestParam(required = false) String q, @RequestParam(defaultValue = "0") int page) {
        return service.users(role, q, page);
    }

    @GetMapping("/users/{id}")
    public UserView user(@PathVariable long id) { return service.user(id); }

    @PostMapping("/users/{id}/assignment")
    public UserView assign(@PathVariable long id, @Valid @RequestBody Assignment form) { return service.assign(id, form.hotelId()); }

    @PostMapping("/users/{id}/status")
    public UserView enabled(@PathVariable long id, @Valid @RequestBody Status form, Authentication caller) {
        return service.setEnabled(id, form.enabled(), caller);
    }

    @PostMapping("/users/{id}/role")
    public UserView role(@PathVariable long id, @Valid @RequestBody Role form, Authentication caller) {
        return service.setRole(id, form.role(), caller);
    }

    @GetMapping("/bookings")
    public PageResponse<BookingResponse> bookings(@RequestParam(required = false) Long hotelId,
            @RequestParam(required = false) BookingStatus status, @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "15") int size) {
        return bookingService.searchOperationsBookings(hotelId, status, q, page, size);
    }

    public record Assignment(@Positive Long hotelId) {}
    public record Status(@NotNull Boolean enabled) {}
    public record Role(@NotNull UserRole role) {}
}
