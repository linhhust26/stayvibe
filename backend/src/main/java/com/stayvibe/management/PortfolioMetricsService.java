package com.stayvibe.management;

import com.stayvibe.booking.entity.BookingStatus;
import com.stayvibe.booking.entity.PaymentStatus;
import com.stayvibe.booking.repository.BookingRepository;
import com.stayvibe.hotel.entity.HotelStatus;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.hotel.repository.RoomRepository;
import com.stayvibe.user.entity.UserRole;
import com.stayvibe.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PortfolioMetricsService {
    private final HotelRepository hotels;
    private final RoomRepository rooms;
    private final BookingRepository bookings;
    private final UserRepository users;
    private final Clock clock;

    public PortfolioMetrics forVendor(long ownerId) {
        return metrics(ownerId);
    }

    public PortfolioMetrics forAdmin() {
        return metrics(null);
    }

    private PortfolioMetrics metrics(Long ownerId) {
        Map<HotelStatus, Long> properties = new EnumMap<>(HotelStatus.class);
        for (var count : hotels.countPortfolioStatuses(ownerId)) properties.put(count.status(), count.total());
        Map<BookingStatus, Long> byStatus = new EnumMap<>(BookingStatus.class);
        for (var count : bookings.countPortfolioStatuses(ownerId)) byStatus.put(count.status(), count.total());
        BigDecimal revenue = bookings.sumPortfolioRevenue(ownerId, PaymentStatus.PAID);
        LocalDate since = LocalDate.now(clock).withDayOfMonth(1).minusMonths(11);
        List<MonthlyBooking> months = bookings.groupPortfolioMonths(ownerId, since, PaymentStatus.PAID);
        boolean global = ownerId == null;
        return new PortfolioMetrics(properties.values().stream().mapToLong(Long::longValue).sum(), rooms.countPortfolio(ownerId),
                byStatus.values().stream().mapToLong(Long::longValue).sum(), revenue,
                properties, byStatus, months, global ? users.count() : null,
                global ? users.countByRole(UserRole.VENDOR) : null, global ? users.countByRole(UserRole.STAFF) : null);
    }

    public record HotelCount(HotelStatus status, Long total) {}
    public record BookingCount(BookingStatus status, Long total) {}
    public record MonthlyBooking(Integer year, Integer month, Long bookings, BigDecimal simulatedRevenue) {}
    public record PortfolioMetrics(long hotels, long rooms, long bookings, BigDecimal simulatedRevenue,
                                   Map<HotelStatus, Long> hotelStatuses, Map<BookingStatus, Long> bookingStatuses,
                                   List<MonthlyBooking> months, Long users, Long vendors, Long staff) {}
}
