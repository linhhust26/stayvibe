package com.stayvibe.booking.repository;

import com.stayvibe.booking.entity.Booking;
import com.stayvibe.booking.dto.BookingOperationsMetrics;
import com.stayvibe.booking.entity.BookingStatus;
import com.stayvibe.booking.entity.PaymentStatus;
import com.stayvibe.management.PortfolioMetricsService;
import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @EntityGraph(attributePaths = {"hotel", "roomType", "customer"})
    Optional<Booking> findByBookingCode(String bookingCode);

    @EntityGraph(attributePaths = {"hotel", "roomType", "customer"})
    Optional<Booking> findByIdempotencyKey(String idempotencyKey);

    @EntityGraph(attributePaths = {"hotel", "roomType"})
    @Query("""
            select booking from Booking booking left join booking.customer customer
            where (customer.keycloakId = :subject or (customer.id is null and lower(booking.guestEmail) = :verifiedEmail))
              and (:status is null or booking.status = :status)
            """)
    Page<Booking> findCustomerBookings(String subject, String verifiedEmail, BookingStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"hotel", "roomType"})
    @Query("""
            select booking from Booking booking
            where (:hotelId is null or booking.hotel.id = :hotelId)
              and (:status is null or booking.status = :status)
              and (:search = '' or locate(:search, lower(booking.bookingCode)) > 0
                                or locate(:search, lower(booking.guestFullName)) > 0)
            """)
    Page<Booking> searchOperationsBookings(Long hotelId, BookingStatus status, String search, Pageable pageable);

    @Query("""
            select new com.stayvibe.booking.dto.BookingOperationsMetrics(
                count(booking),
                coalesce(sum(case when booking.status = :pending then 1L else 0L end), 0L),
                coalesce(sum(case when booking.status = :confirmed then 1L else 0L end), 0L),
                coalesce(sum(case when booking.status = :checkedIn then 1L else 0L end), 0L),
                coalesce(sum(case when booking.status = :confirmed and booking.checkInDate = :today then 1L else 0L end), 0L),
                coalesce(sum(case when booking.status = :checkedIn and booking.checkOutDate = :today then 1L else 0L end), 0L))
            from Booking booking
            where booking.hotel.id = :hotelId
            """)
    BookingOperationsMetrics getOperationsMetrics(Long hotelId, LocalDate today, BookingStatus pending,
                                                  BookingStatus confirmed, BookingStatus checkedIn);

    @Query("""
            select new com.stayvibe.management.PortfolioMetricsService$BookingCount(booking.status, count(booking))
            from Booking booking where (:ownerId is null or booking.hotel.owner.id = :ownerId) group by booking.status
            """)
    List<PortfolioMetricsService.BookingCount> countPortfolioStatuses(Long ownerId);

    @Query("""
            select coalesce(sum(booking.totalAmount), 0)
            from Booking booking where (:ownerId is null or booking.hotel.owner.id = :ownerId)
                 and booking.paymentStatus = :paid
            """)
    BigDecimal sumPortfolioRevenue(Long ownerId, PaymentStatus paid);

    @Query("""
            select new com.stayvibe.management.PortfolioMetricsService$MonthlyBooking(year(booking.checkInDate),
                month(booking.checkInDate), count(booking),
                coalesce(sum(case when booking.paymentStatus = :paid then booking.totalAmount else 0 end), 0))
            from Booking booking where (:ownerId is null or booking.hotel.owner.id = :ownerId)
                and booking.checkInDate >= :since
            group by year(booking.checkInDate), month(booking.checkInDate)
            order by year(booking.checkInDate), month(booking.checkInDate)
            """)
    List<PortfolioMetricsService.MonthlyBooking> groupPortfolioMonths(Long ownerId, LocalDate since, PaymentStatus paid);

    boolean existsByBookingCode(String bookingCode);

    /**
     * Khóa dòng bookings khi chuyển trạng thái giữ chỗ. Worker hết hạn và lễ tân xác nhận chuyển khoản có thể
     * chạy CÙNG LÚC trên cùng một đơn – khóa này buộc chúng tuần tự để không có đơn vừa EXPIRED vừa PAID.
     * Không join fetch để FOR UPDATE chỉ khóa đúng dòng bookings.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "5000"))
    @Query("select booking from Booking booking where booking.bookingCode = :bookingCode")
    Optional<Booking> findByBookingCodeForUpdate(String bookingCode);

    @Query("""
            select booking.bookingCode from Booking booking
            where booking.status = com.stayvibe.booking.entity.BookingStatus.PENDING_PAYMENT
              and booking.holdExpiresAt <= :threshold
            order by booking.holdExpiresAt
            """)
    List<String> findBookingCodesWithHoldExpiredBefore(Instant threshold, Limit limit);

    @EntityGraph(attributePaths = {"hotel", "roomType"})
    List<Booking> findTop50ByHotelIdOrderByCreatedAtDesc(Long hotelId);

    @Query("select booking.confirmationEmailSentAt is not null from Booking booking where booking.bookingCode = :bookingCode")
    Optional<Boolean> isConfirmationEmailSent(String bookingCode);

    @Modifying
    @Query("""
            update Booking booking set booking.confirmationEmailSentAt = :sentAt
            where booking.bookingCode = :bookingCode and booking.confirmationEmailSentAt is null
            """)
    int markConfirmationEmailSent(String bookingCode, Instant sentAt);
}
