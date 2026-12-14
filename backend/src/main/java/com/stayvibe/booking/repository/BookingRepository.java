package com.stayvibe.booking.repository;

import com.stayvibe.booking.entity.Booking;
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
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @EntityGraph(attributePaths = {"hotel", "roomType", "customer"})
    Optional<Booking> findByBookingCode(String bookingCode);

    @EntityGraph(attributePaths = {"hotel", "roomType", "customer"})
    Optional<Booking> findByIdempotencyKey(String idempotencyKey);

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
