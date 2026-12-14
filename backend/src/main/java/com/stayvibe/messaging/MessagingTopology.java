package com.stayvibe.messaging;

/**
 * Tên exchange / queue / routing key RabbitMQ – một nguồn duy nhất cho cả producer, consumer và cấu hình.
 *
 * <pre>
 *                                     ┌─ "booking.created" ───────────▶ booking.created.queue    ─▶ Email xác nhận + QR
 *  BookingService ─▶ stayvibe.booking.events (topic)
 *   (after commit)                    └─ "booking.#" ─────────────────▶ hotel.notification.queue ─▶ WebSocket lễ tân
 *
 *                 ─▶ stayvibe.booking.delayed (x-delayed-message, header x-delay = 15')
 *                                     └─ "booking.expiration" ────────▶ booking.expiration.queue ─▶ Worker hủy giữ chỗ
 *
 *  Mọi queue ─(lỗi sau N lần retry)─▶ stayvibe.dlx (direct) ─▶ &lt;queue&gt;.dlq   (để điều tra / replay thủ công)
 * </pre>
 */
public final class MessagingTopology {

    // Exchanges
    public static final String BOOKING_EVENTS_EXCHANGE = "stayvibe.booking.events";
    public static final String BOOKING_DELAYED_EXCHANGE = "stayvibe.booking.delayed";
    public static final String DEAD_LETTER_EXCHANGE = "stayvibe.dlx";

    // Queues
    public static final String BOOKING_CREATED_QUEUE = "booking.created.queue";
    public static final String BOOKING_EXPIRATION_QUEUE = "booking.expiration.queue";
    public static final String HOTEL_NOTIFICATION_QUEUE = "hotel.notification.queue";

    // Routing keys
    public static final String BOOKING_CREATED_ROUTING_KEY = "booking.created";
    public static final String ALL_BOOKING_EVENTS_PATTERN = "booking.#";
    public static final String BOOKING_EXPIRATION_ROUTING_KEY = "booking.expiration";

    /** Header của plugin rabbitmq_delayed_message_exchange: số mili giây giữ message trước khi route. */
    public static final String DELAY_HEADER = "x-delay";

    private MessagingTopology() {
    }

    public static String deadLetterQueueOf(String queueName) {
        return queueName.replace(".queue", ".dlq");
    }
}
