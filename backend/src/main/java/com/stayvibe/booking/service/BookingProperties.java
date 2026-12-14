package com.stayvibe.booking.service;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * @param holdDuration            thời gian giữ chỗ cho đơn chờ thanh toán (mặc định 15 phút)
 * @param expirationSweepEnabled  bật lưới an toàn quét giữ chỗ quá hạn
 * @param expirationSweepInterval chu kỳ quét
 * @param expirationSweepGrace    chỉ quét đơn đã quá hạn hơn khoảng này – nhường worker RabbitMQ xử lý trước
 */
@ConfigurationProperties("application.booking")
public record BookingProperties(
        Duration holdDuration,
        boolean expirationSweepEnabled,
        Duration expirationSweepInterval,
        Duration expirationSweepGrace
) {

    public BookingProperties {
        holdDuration = holdDuration == null ? Duration.ofMinutes(15) : holdDuration;
        expirationSweepInterval = expirationSweepInterval == null ? Duration.ofMinutes(1) : expirationSweepInterval;
        expirationSweepGrace = expirationSweepGrace == null ? Duration.ofSeconds(30) : expirationSweepGrace;
    }
}
