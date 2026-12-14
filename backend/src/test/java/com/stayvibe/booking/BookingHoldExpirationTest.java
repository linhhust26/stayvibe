package com.stayvibe.booking;

import com.stayvibe.booking.dto.BookingResponse;
import com.stayvibe.booking.entity.BookingStatus;
import com.stayvibe.booking.entity.PaymentMethod;
import com.stayvibe.booking.event.BookingEvent;
import com.stayvibe.booking.event.BookingEventType;
import com.stayvibe.booking.event.BookingExpirationMessage;
import com.stayvibe.booking.event.BookingMessagePublisher;
import com.stayvibe.booking.repository.BookingRepository;
import com.stayvibe.booking.service.AvailabilityService;
import com.stayvibe.booking.service.BookingService;
import com.stayvibe.common.exception.PaymentDeclinedException;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.hotel.repository.RoomTypeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.SpyBean;
import org.springframework.test.context.ActiveProfiles;

import java.time.Duration;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/**
 * Kiểm tra luồng event-driven ở tầng service với publisher giả (không cần RabbitMQ):
 * event chỉ đi sau commit, giữ chỗ hết hạn mở lại phòng, worker idempotent.
 * Thời gian giữ chỗ đặt 1 giây để không phải chờ 15 phút.
 */
@SpringBootTest(properties = "application.booking.hold-duration=PT1S")
@ActiveProfiles("test")
class BookingHoldExpirationTest {

    @SpyBean
    private BookingMessagePublisher bookingMessagePublisher;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private AvailabilityService availabilityService;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private HotelRepository hotelRepository;

    @Autowired
    private RoomTypeRepository roomTypeRepository;

    private Long roomTypeId;

    @BeforeEach
    void setUp() {
        roomTypeId = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, "bay-view-ha-long");
        clearInvocations(bookingMessagePublisher);
    }

    @Test
    void unpaidHoldIsExpiredByWorkerAndRoomsAreReleased() {
        LocalDate checkInDate = LocalDate.now().plusDays(150);
        LocalDate checkOutDate = checkInDate.plusDays(2);

        BookingResponse booking = bookingService.createBooking(BookingTestFixtures.bookingRequest(
                roomTypeId, checkInDate, checkOutDate, 2, PaymentMethod.BANK_TRANSFER, null), null);

        assertThat(booking.status()).isEqualTo(BookingStatus.PENDING_PAYMENT);
        assertThat(availableRooms(checkInDate, checkOutDate)).isEqualTo(2);

        // Sau commit: 1 event booking.created + 1 message hẹn giờ trên delayed exchange.
        ArgumentCaptor<BookingEvent> eventCaptor = ArgumentCaptor.forClass(BookingEvent.class);
        verify(bookingMessagePublisher).publish(eventCaptor.capture());
        assertThat(eventCaptor.getValue().type()).isEqualTo(BookingEventType.BOOKING_CREATED);
        assertThat(eventCaptor.getValue().holdExpiresAt()).isEqualTo(booking.holdExpiresAt());
        ArgumentCaptor<BookingExpirationMessage> expirationCaptor = ArgumentCaptor.forClass(BookingExpirationMessage.class);
        verify(bookingMessagePublisher).scheduleHoldExpiration(expirationCaptor.capture(), any(Duration.class));
        assertThat(expirationCaptor.getValue().bookingCode()).isEqualTo(booking.bookingCode());

        // Worker nhận message hết hạn.
        assertThat(bookingService.expireHold(booking.bookingCode())).isTrue();
        assertThat(bookingRepository.findByBookingCode(booking.bookingCode()).orElseThrow().getStatus())
                .isEqualTo(BookingStatus.EXPIRED);
        assertThat(availableRooms(checkInDate, checkOutDate)).isEqualTo(4);

        // RabbitMQ giao lại message (at-least-once) -> không làm gì thêm.
        assertThat(bookingService.expireHold(booking.bookingCode())).isFalse();
        verify(bookingMessagePublisher, org.mockito.Mockito.times(2)).publish(eventCaptor.capture());
        assertThat(eventCaptor.getValue().type()).isEqualTo(BookingEventType.BOOKING_EXPIRED);
    }

    @Test
    void confirmedBookingIsNeverExpired() {
        LocalDate checkInDate = LocalDate.now().plusDays(160);
        BookingResponse booking = bookingService.createBooking(BookingTestFixtures.bookingRequest(
                roomTypeId, checkInDate, checkInDate.plusDays(1), 1, PaymentMethod.E_WALLET, null), null);

        assertThat(booking.status()).isEqualTo(BookingStatus.CONFIRMED);
        verify(bookingMessagePublisher, never()).scheduleHoldExpiration(any(), any());
        assertThat(bookingService.expireHold(booking.bookingCode())).isFalse();
    }

    @Test
    void rolledBackBookingPublishesNoEvent() {
        LocalDate checkInDate = LocalDate.now().plusDays(170);

        assertThatThrownBy(() -> bookingService.createBooking(BookingTestFixtures.bookingRequest(
                roomTypeId, checkInDate, checkInDate.plusDays(1), 1, PaymentMethod.CREDIT_CARD, "0002"), null))
                .isInstanceOf(PaymentDeclinedException.class);

        verify(bookingMessagePublisher, never()).publish(any());
        verify(bookingMessagePublisher, never()).scheduleHoldExpiration(any(), any());
    }

    private int availableRooms(LocalDate checkInDate, LocalDate checkOutDate) {
        return availabilityService.getPriceQuote(roomTypeId, checkInDate, checkOutDate, 1).availableRooms();
    }
}
