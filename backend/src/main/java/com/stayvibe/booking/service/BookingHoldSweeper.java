package com.stayvibe.booking.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.Limit;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.stayvibe.booking.repository.BookingRepository;

import java.time.Clock;
import java.util.List;

/**
 * Lưới an toàn cho cơ chế hết hạn giữ chỗ. Đường chính là delayed message trên RabbitMQ; sweeper chỉ bắt các đơn
 * đã quá hạn hơn {@code expiration-sweep-grace} mà vẫn PENDING_PAYMENT (broker down lúc đặt, message rơi vào DLQ,
 * tiến trình chết giữa commit và publish...). Nhờ {@link BookingService#expireHold} idempotent nên chạy trùng cũng an toàn.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "application.booking.expiration-sweep-enabled", havingValue = "true", matchIfMissing = true)
public class BookingHoldSweeper {

    private static final int BATCH_SIZE = 100;

    private final BookingRepository bookingRepository;
    private final BookingService bookingService;
    private final BookingProperties bookingProperties;
    private final Clock clock;

    @Scheduled(fixedDelayString = "${application.booking.expiration-sweep-interval:PT1M}",
            initialDelayString = "${application.booking.expiration-sweep-interval:PT1M}")
    public void expireOverdueHolds() {
        List<String> overdueBookingCodes = bookingRepository.findBookingCodesWithHoldExpiredBefore(
                clock.instant().minus(bookingProperties.expirationSweepGrace()), Limit.of(BATCH_SIZE));
        if (overdueBookingCodes.isEmpty()) {
            return;
        }
        log.warn("Sweeper phát hiện {} giữ chỗ quá hạn chưa được worker RabbitMQ xử lý", overdueBookingCodes.size());
        for (String bookingCode : overdueBookingCodes) {
            try {
                bookingService.expireHold(bookingCode);
            } catch (RuntimeException exception) {
                log.error("Sweeper không hủy được giữ chỗ đơn {}", bookingCode, exception);
            }
        }
    }
}
