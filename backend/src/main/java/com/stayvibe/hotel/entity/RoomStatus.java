package com.stayvibe.hotel.entity;

/**
 * Trạng thái vận hành vật lý của một phòng cụ thể (do STAFF cập nhật).
 * Tình trạng còn trống theo ngày sẽ được tính từ bảng đặt phòng ở phase sau.
 */
public enum RoomStatus {
    AVAILABLE,
    OCCUPIED,
    CLEANING,
    MAINTENANCE,
    OUT_OF_SERVICE
}
