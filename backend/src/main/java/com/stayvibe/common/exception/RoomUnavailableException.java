package com.stayvibe.common.exception;

/**
 * Không còn đủ phòng trống cho khoảng ngày yêu cầu. Trả về HTTP 409 Conflict.
 */
public class RoomUnavailableException extends RuntimeException {

    private final int availableRooms;

    public RoomUnavailableException(int requestedRooms, int availableRooms) {
        super(availableRooms == 0
                ? "Loại phòng này đã hết phòng trong khoảng thời gian bạn chọn"
                : "Chỉ còn %d phòng trống, không đủ cho %d phòng bạn yêu cầu".formatted(availableRooms, requestedRooms));
        this.availableRooms = availableRooms;
    }

    public int getAvailableRooms() {
        return availableRooms;
    }
}
