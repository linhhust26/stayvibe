package com.stayvibe.booking.service;

import com.stayvibe.common.exception.BusinessRuleException;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Khoảng lưu trú nửa mở [checkInDate, checkOutDate) đã được kiểm tra hợp lệ.
 */
public record StayPeriod(LocalDate checkInDate, LocalDate checkOutDate) {

    public static final int MAXIMUM_NIGHTS = 30;
    public static final int MAXIMUM_DAYS_IN_ADVANCE = 365;

    public static StayPeriod of(LocalDate checkInDate, LocalDate checkOutDate, Clock clock) {
        if (checkInDate == null || checkOutDate == null) {
            throw new BusinessRuleException("STAY_DATES_REQUIRED", "Vui lòng chọn ngày nhận phòng và trả phòng");
        }
        LocalDate today = LocalDate.now(clock);
        if (checkInDate.isBefore(today)) {
            throw new BusinessRuleException("CHECK_IN_IN_PAST", "Ngày nhận phòng không được ở trong quá khứ");
        }
        if (!checkOutDate.isAfter(checkInDate)) {
            throw new BusinessRuleException("INVALID_STAY_RANGE", "Ngày trả phòng phải sau ngày nhận phòng");
        }
        if (ChronoUnit.DAYS.between(checkInDate, checkOutDate) > MAXIMUM_NIGHTS) {
            throw new BusinessRuleException("STAY_TOO_LONG", "Mỗi đơn chỉ được đặt tối đa %d đêm".formatted(MAXIMUM_NIGHTS));
        }
        if (checkInDate.isAfter(today.plusDays(MAXIMUM_DAYS_IN_ADVANCE))) {
            throw new BusinessRuleException("CHECK_IN_TOO_FAR",
                    "Chỉ nhận đặt phòng trước tối đa %d ngày".formatted(MAXIMUM_DAYS_IN_ADVANCE));
        }
        return new StayPeriod(checkInDate, checkOutDate);
    }

    public int numberOfNights() {
        return (int) ChronoUnit.DAYS.between(checkInDate, checkOutDate);
    }
}
