package com.stayvibe.booking.event;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.Clock;
import java.time.Duration;

/**
 * Cầu nối Spring event → RabbitMQ, chỉ chạy khi giao dịch đã COMMIT thành công.
 *
 * <p>Vì sao không gửi thẳng trong BookingService? Nếu gửi trước commit rồi giao dịch rollback (hết phòng, thẻ bị từ chối,
 * vi phạm ràng buộc EXCLUDE...), khách sẽ nhận email cho một đơn không tồn tại và worker sẽ thao tác trên dữ liệu ma.
 * Gửi sau commit đảm bảo consumer luôn đọc thấy đơn trong database.
 *
 * <p>Giới hạn còn lại: tiến trình chết đúng giữa commit và publish thì mất event. Mức production sẽ dùng
 * Transactional Outbox (ghi event vào bảng outbox trong cùng giao dịch, relay đọc bảng gửi đi).
 */
@Component
@RequiredArgsConstructor
public class BookingEventRelay {

    private final BookingMessagePublisher bookingMessagePublisher;
    private final Clock clock;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void relay(BookingEvent event) {
        bookingMessagePublisher.publish(event);

        if (event.type() == BookingEventType.BOOKING_CREATED && event.holdExpiresAt() != null) {
            bookingMessagePublisher.scheduleHoldExpiration(
                    new BookingExpirationMessage(event.bookingCode(), event.holdExpiresAt()),
                    Duration.between(clock.instant(), event.holdExpiresAt()));
        }
    }
}
