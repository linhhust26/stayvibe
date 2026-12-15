package com.stayvibe.hotel.repository;

import com.stayvibe.hotel.entity.Room;
import com.stayvibe.hotel.entity.RoomStatus;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;

public interface RoomRepository extends JpaRepository<Room, Long> {

    List<Room> findAllByHotelIdOrderByRoomNumberAsc(Long hotelId);

    @Query("select count(room) from Room room where (:ownerId is null or room.hotel.owner.id = :ownerId)")
    long countPortfolio(Long ownerId);

    long countByRoomTypeIdAndStatus(Long roomTypeId, RoomStatus status);

    /**
     * Các phòng vật lý của loại phòng chưa bị gán cho booking nào còn hiệu lực trong
     * khoảng [checkInDate, checkOutDate). Hai khoảng nửa mở chồng lấn khi
     * existing.checkIn < requested.checkOut và existing.checkOut > requested.checkIn,
     * nên khách trả phòng ngày 10 và khách nhận phòng ngày 10 không xung đột.
     */
    @Query("""
            select room from Room room
            where room.roomType.id = :roomTypeId
              and room.status not in (com.stayvibe.hotel.entity.RoomStatus.OUT_OF_SERVICE, com.stayvibe.hotel.entity.RoomStatus.MAINTENANCE)
              and not exists (
                  select bookingRoom.id from BookingRoom bookingRoom
                  where bookingRoom.room = room
                    and bookingRoom.active = true
                    and bookingRoom.checkInDate < :checkOutDate
                    and bookingRoom.checkOutDate > :checkInDate
              )
            order by room.roomNumber
            """)
    List<Room> findAvailableRooms(Long roomTypeId, LocalDate checkInDate, LocalDate checkOutDate, Limit limit);

    @Query("""
            select room.roomType.id as roomTypeId, count(room) as roomCount
            from Room room
            where room.hotel.id = :hotelId
              and room.status not in (com.stayvibe.hotel.entity.RoomStatus.OUT_OF_SERVICE, com.stayvibe.hotel.entity.RoomStatus.MAINTENANCE)
              and not exists (
                  select bookingRoom.id from BookingRoom bookingRoom
                  where bookingRoom.room = room
                    and bookingRoom.active = true
                    and bookingRoom.checkInDate < :checkOutDate
                    and bookingRoom.checkOutDate > :checkInDate
              )
            group by room.roomType.id
            """)
    List<RoomCountProjection> countAvailableRoomsByRoomType(Long hotelId, LocalDate checkInDate, LocalDate checkOutDate);

    @Query("""
            select room.roomType.id as roomTypeId, count(room) as roomCount
            from Room room
            where room.hotel.id = :hotelId
              and room.status not in (com.stayvibe.hotel.entity.RoomStatus.OUT_OF_SERVICE, com.stayvibe.hotel.entity.RoomStatus.MAINTENANCE)
            group by room.roomType.id
            """)
    List<RoomCountProjection> countSellableRoomsByRoomType(Long hotelId);
}
