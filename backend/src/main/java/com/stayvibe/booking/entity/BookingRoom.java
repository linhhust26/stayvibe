package com.stayvibe.booking.entity;

import com.stayvibe.common.entity.BaseEntity;
import com.stayvibe.hotel.entity.Room;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

/**
 * Gán một phòng vật lý cho một đơn đặt phòng trong khoảng [checkInDate, checkOutDate).
 * Ngày được lặp lại từ Booking để PostgreSQL áp ràng buộc EXCLUDE chống chồng lấn
 * trực tiếp trên bảng này (xem db/postgresql-booking-constraints.sql).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "booking_rooms",
        indexes = {
                @Index(name = "index_booking_rooms_room_stay", columnList = "room_id, check_in_date, check_out_date")
        }
)
public class BookingRoom extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "booking_id", nullable = false)
    private Booking booking;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private Room room;

    @Column(name = "check_in_date", nullable = false)
    private LocalDate checkInDate;

    @Column(name = "check_out_date", nullable = false)
    private LocalDate checkOutDate;

    /**
     * false khi đơn bị hủy – phòng được trả lại kho nhưng lịch sử vẫn được giữ.
     */
    @Column(name = "active", nullable = false)
    private boolean active;
}
