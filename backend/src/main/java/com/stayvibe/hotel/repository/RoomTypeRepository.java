package com.stayvibe.hotel.repository;

import com.stayvibe.hotel.entity.RoomType;
import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;

import java.util.List;
import java.util.Optional;

public interface RoomTypeRepository extends JpaRepository<RoomType, Long> {

    List<RoomType> findAllByHotelIdOrderByNameAsc(Long hotelId);

    List<RoomType> findAllByHotelIdAndActiveTrueOrderByBasePriceAsc(Long hotelId);

    /**
     * SELECT ... FOR UPDATE trên đúng một dòng room_types (PostgreSQL: FOR NO KEY UPDATE).
     * Mọi giao dịch đặt cùng loại phòng phải xếp hàng tại đây, nên bước "đếm phòng trống
     * → gán phòng" phía sau không thể bị xen kẽ. Không join fetch hotel để tránh khóa luôn
     * dòng hotels (sẽ tuần tự hóa cả các loại phòng khác của cùng khách sạn).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "5000"))
    @Query("select roomType from RoomType roomType where roomType.id = :roomTypeId")
    Optional<RoomType> findByIdForUpdate(Long roomTypeId);
}
