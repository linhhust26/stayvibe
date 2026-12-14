package com.stayvibe.booking.messaging;

import com.stayvibe.booking.event.BookingEvent;
import com.stayvibe.websocket.HotelNotificationDestinations;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import static com.stayvibe.messaging.MessagingTopology.HOTEL_NOTIFICATION_QUEUE;

/**
 * Consumer {@code hotel.notification.queue}: chuyển mọi event vòng đời đơn (tạo mới, thanh toán, hủy, hết hạn)
 * tới màn hình Vận hành/Lễ tân của đúng chi nhánh qua WebSocket STOMP.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class HotelNotificationConsumer {

    private final SimpMessagingTemplate simpMessagingTemplate;

    @RabbitListener(id = "hotel-notification-websocket", queues = HOTEL_NOTIFICATION_QUEUE)
    public void onBookingEvent(BookingEvent event) {
        String destination = HotelNotificationDestinations.bookingsOf(event.hotelId());
        simpMessagingTemplate.convertAndSend(destination, event);
        log.debug("Đẩy {} của đơn {} tới {}", event.type(), event.bookingCode(), destination);
    }
}
