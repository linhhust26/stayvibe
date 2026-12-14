package com.stayvibe.booking.messaging;

import com.stayvibe.booking.event.BookingExpirationMessage;
import com.stayvibe.booking.service.BookingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import static com.stayvibe.messaging.MessagingTopology.BOOKING_EXPIRATION_QUEUE;

/**
 * Worker {@code booking.expiration.queue}: message tới đúng lúc hết 15 phút giữ chỗ (nhờ delayed exchange).
 * Nếu khách chưa thanh toán, hủy giữ chỗ và mở lại phòng; nếu đã thanh toán/hủy thì bỏ qua (idempotent).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class BookingExpirationConsumer {

    private final BookingService bookingService;

    @RabbitListener(id = "booking-expiration-worker", queues = BOOKING_EXPIRATION_QUEUE)
    public void onHoldExpiration(BookingExpirationMessage message) {
        boolean expired = bookingService.expireHold(message.bookingCode());
        log.info("Xử lý hết hạn giữ chỗ đơn {} → {}", message.bookingCode(), expired ? "đã hủy, mở lại phòng" : "không cần hủy");
    }
}
