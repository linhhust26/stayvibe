package com.stayvibe.booking.entity;

import com.stayvibe.common.entity.BaseEntity;
import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.Room;
import com.stayvibe.hotel.entity.RoomType;
import com.stayvibe.user.entity.User;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Một đơn đặt phòng. Giá được "chụp" (snapshot) tại thời điểm đặt để không bị ảnh hưởng
 * khi vendor thay đổi giá loại phòng về sau.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "bookings",
        indexes = {
                @Index(name = "index_bookings_hotel_id", columnList = "hotel_id"),
                @Index(name = "index_bookings_room_type_stay", columnList = "room_type_id, check_in_date, check_out_date"),
                @Index(name = "index_bookings_guest_email", columnList = "guest_email"),
                @Index(name = "index_bookings_customer_id", columnList = "customer_id")
        }
)
public class Booking extends BaseEntity {

    @Column(name = "booking_code", nullable = false, unique = true, length = 20)
    private String bookingCode;

    /**
     * Khóa chống gửi trùng (double submit) do client sinh ra cho mỗi lần mở form thanh toán.
     */
    @Column(name = "idempotency_key", nullable = false, unique = true, length = 64)
    private String idempotencyKey;

    /**
     * Null khi khách đặt mà không đăng nhập (guest checkout).
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private User customer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "hotel_id", nullable = false)
    private Hotel hotel;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_type_id", nullable = false)
    private RoomType roomType;

    @Column(name = "check_in_date", nullable = false)
    private LocalDate checkInDate;

    @Column(name = "check_out_date", nullable = false)
    private LocalDate checkOutDate;

    @Column(name = "number_of_nights", nullable = false)
    private Integer numberOfNights;

    @Column(name = "number_of_rooms", nullable = false)
    private Integer numberOfRooms;

    @Column(name = "adults", nullable = false)
    private Integer adults;

    @Column(name = "children", nullable = false)
    private Integer children;

    @Column(name = "guest_full_name", nullable = false, length = 150)
    private String guestFullName;

    @Column(name = "guest_email", nullable = false, length = 255)
    private String guestEmail;

    @Column(name = "guest_phone_number", nullable = false, length = 20)
    private String guestPhoneNumber;

    @Column(name = "special_requests", length = 1000)
    private String specialRequests;

    @Column(name = "estimated_arrival_time", length = 20)
    private String estimatedArrivalTime;

    @Column(name = "nightly_rate", nullable = false, precision = 15, scale = 2)
    private BigDecimal nightlyRate;

    @Column(name = "subtotal_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal subtotalAmount;

    @Column(name = "service_charge_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal serviceChargeAmount;

    @Column(name = "value_added_tax_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal valueAddedTaxAmount;

    @Column(name = "total_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalAmount;

    @Builder.Default
    @Column(name = "currency", nullable = false, length = 3)
    private String currency = "VND";

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private BookingStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false, length = 20)
    private PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 20)
    private PaymentStatus paymentStatus;

    @Column(name = "payment_transaction_reference", length = 100)
    private String paymentTransactionReference;

    @Column(name = "card_last_four_digits", length = 4)
    private String cardLastFourDigits;

    @Column(name = "checked_in_at")
    private Instant checkedInAt;

    @Column(name = "checked_out_at")
    private Instant checkedOutAt;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    /**
     * Hạn chót thanh toán của đơn PENDING_PAYMENT. Quá hạn này worker RabbitMQ sẽ hủy giữ chỗ.
     */
    @Column(name = "hold_expires_at")
    private Instant holdExpiresAt;

    /**
     * Đánh dấu email xác nhận đã gửi – consumer RabbitMQ nhận lại message (at-least-once) sẽ không gửi trùng.
     */
    @Column(name = "confirmation_email_sent_at")
    private Instant confirmationEmailSentAt;

    @Builder.Default
    @OneToMany(mappedBy = "booking", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<BookingRoom> bookingRooms = new ArrayList<>();

    public void assignRoom(Room room) {
        BookingRoom bookingRoom = BookingRoom.builder()
                .booking(this)
                .room(room)
                .checkInDate(checkInDate)
                .checkOutDate(checkOutDate)
                .active(true)
                .build();
        bookingRooms.add(bookingRoom);
    }

    /**
     * Hủy đơn và giải phóng các phòng đã gán để chúng xuất hiện lại trong kho phòng trống.
     */
    public void cancel(Instant cancellationTime) {
        this.status = BookingStatus.CANCELLED;
        this.cancelledAt = cancellationTime;
        this.holdExpiresAt = null;
        if (paymentStatus == PaymentStatus.PAID) {
            this.paymentStatus = PaymentStatus.REFUNDED;
        }
        releaseRooms();
    }

    /**
     * Đặt đơn vào trạng thái giữ chỗ chờ thanh toán đến {@code expiresAt}.
     */
    public void holdUntil(Instant expiresAt) {
        this.status = BookingStatus.PENDING_PAYMENT;
        this.holdExpiresAt = expiresAt;
    }

    public boolean isHoldExpiredAt(Instant moment) {
        return status == BookingStatus.PENDING_PAYMENT && holdExpiresAt != null && !moment.isBefore(holdExpiresAt);
    }

    /**
     * Hết hạn giữ chỗ: mở lại phòng trống. Giữ nguyên holdExpiresAt làm dấu vết thời điểm hết hạn.
     */
    public void expireHold(Instant expirationTime) {
        this.status = BookingStatus.EXPIRED;
        this.cancelledAt = expirationTime;
        releaseRooms();
    }

    public void confirmPayment(String transactionReference) {
        this.status = BookingStatus.CONFIRMED;
        this.paymentStatus = PaymentStatus.PAID;
        this.paymentTransactionReference = transactionReference;
        this.holdExpiresAt = null;
    }

    public void checkIn(Instant at) {
        status = BookingStatus.CHECKED_IN;
        checkedInAt = at;
    }

    public void checkOut(Instant at) {
        status = BookingStatus.CHECKED_OUT;
        checkedOutAt = at;
        if (paymentMethod == PaymentMethod.PAY_AT_HOTEL && paymentStatus == PaymentStatus.UNPAID) {
            paymentStatus = PaymentStatus.PAID;
            paymentTransactionReference = "HOTEL-" + bookingCode;
        }
        releaseRooms();
    }

    public void markNoShow() {
        status = BookingStatus.NO_SHOW;
        releaseRooms();
    }

    private void releaseRooms() {
        bookingRooms.forEach(bookingRoom -> bookingRoom.setActive(false));
    }
}
