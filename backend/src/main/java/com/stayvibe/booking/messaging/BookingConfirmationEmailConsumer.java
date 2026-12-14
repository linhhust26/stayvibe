package com.stayvibe.booking.messaging;

import com.stayvibe.booking.event.BookingEvent;
import com.stayvibe.booking.service.BookingService;
import com.stayvibe.notification.BookingConfirmationMailer;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import static com.stayvibe.messaging.MessagingTopology.BOOKING_CREATED_QUEUE;

/**
 * Consumer {@code booking.created.queue}: gửi email xác nhận kèm QR. SMTP chậm (1–3 giây) hay lỗi tạm thời
 * không còn làm chậm/hỏng API đặt phòng; lỗi được retry có backoff, hết lượt thì vào booking.created.dlq.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class BookingConfirmationEmailConsumer {

    private final BookingService bookingService;
    private final BookingConfirmationMailer bookingConfirmationMailer;

    @RabbitListener(id = "booking-confirmation-email", queues = BOOKING_CREATED_QUEUE)
    public void onBookingCreated(BookingEvent event) {
        // RabbitMQ đảm bảo "ít nhất một lần" – message có thể tới lại sau khi consumer chết giữa chừng.
        if (bookingService.isConfirmationEmailSent(event.bookingCode())) {
            log.info("Email đơn {} đã gửi trước đó – bỏ qua message trùng", event.bookingCode());
            return;
        }
        bookingConfirmationMailer.sendBookingConfirmation(event);
        bookingService.markConfirmationEmailSent(event.bookingCode());
    }
}
