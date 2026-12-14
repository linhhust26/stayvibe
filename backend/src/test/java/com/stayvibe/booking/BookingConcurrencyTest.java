package com.stayvibe.booking;

import com.stayvibe.booking.entity.PaymentMethod;
import com.stayvibe.booking.repository.BookingRoomRepository;
import com.stayvibe.booking.service.AvailabilityService;
import com.stayvibe.booking.service.BookingService;
import com.stayvibe.common.exception.RoomUnavailableException;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.hotel.repository.RoomTypeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Mô phỏng nhiều khách bấm "Đặt phòng" cùng một khoảnh khắc. Mọi luồng chờ ở cùng một
 * CountDownLatch rồi được thả ra đồng thời để tối đa hóa khả năng xen kẽ giao dịch.
 */
@SpringBootTest
@ActiveProfiles("test")
class BookingConcurrencyTest {

    private static final int PHYSICAL_ROOMS_PER_ROOM_TYPE = 4;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private AvailabilityService availabilityService;

    @Autowired
    private HotelRepository hotelRepository;

    @Autowired
    private RoomTypeRepository roomTypeRepository;

    @Autowired
    private BookingRoomRepository bookingRoomRepository;

    @Test
    void tenConcurrentGuestsCompetingForFourRoomsResultInExactlyFourBookings() throws Exception {
        Long roomTypeId = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, "may-homestay-sa-pa");
        LocalDate checkInDate = LocalDate.now().plusDays(200);
        LocalDate checkOutDate = checkInDate.plusDays(3);

        ConcurrentOutcome outcome = runConcurrently(10, () -> bookingService.createBooking(
                BookingTestFixtures.bookingRequest(roomTypeId, checkInDate, checkOutDate, 1, PaymentMethod.PAY_AT_HOTEL, null), null));

        assertThat(outcome.successCount()).isEqualTo(PHYSICAL_ROOMS_PER_ROOM_TYPE);
        assertThat(outcome.roomUnavailableCount()).isEqualTo(10 - PHYSICAL_ROOMS_PER_ROOM_TYPE);
        assertThat(outcome.unexpectedErrorCount()).isZero();
        assertThat(availableRooms(roomTypeId, checkInDate, checkOutDate)).isZero();
        assertThat(bookingRoomRepository.countOverlappingAssignments(checkInDate, checkOutDate)).isZero();
    }

    @Test
    void twoGuestsRacingForTheLastRoomOnlyOneSucceeds() throws Exception {
        Long roomTypeId = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, "doi-thong-homestay");
        LocalDate checkInDate = LocalDate.now().plusDays(210);
        LocalDate checkOutDate = checkInDate.plusDays(2);

        bookingService.createBooking(BookingTestFixtures.bookingRequest(
                roomTypeId, checkInDate, checkOutDate, PHYSICAL_ROOMS_PER_ROOM_TYPE - 1, PaymentMethod.PAY_AT_HOTEL, null), null);
        assertThat(availableRooms(roomTypeId, checkInDate, checkOutDate)).isEqualTo(1);

        ConcurrentOutcome outcome = runConcurrently(2, () -> bookingService.createBooking(
                BookingTestFixtures.bookingRequest(roomTypeId, checkInDate, checkOutDate, 1, PaymentMethod.E_WALLET, null), null));

        assertThat(outcome.successCount()).isEqualTo(1);
        assertThat(outcome.roomUnavailableCount()).isEqualTo(1);
        assertThat(availableRooms(roomTypeId, checkInDate, checkOutDate)).isZero();
        assertThat(bookingRoomRepository.countOverlappingAssignments(checkInDate, checkOutDate)).isZero();
    }

    @Test
    void overlappingButDifferentStaysCompeteCorrectly() throws Exception {
        Long roomTypeId = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, "the-loft-apartment-ha-noi");
        LocalDate baseDate = LocalDate.now().plusDays(220);

        // 8 khách: một nửa đặt [ngày 0, ngày 3), một nửa đặt [ngày 2, ngày 5) – chồng lấn đúng một đêm.
        AtomicInteger requestCounter = new AtomicInteger();
        ConcurrentOutcome outcome = runConcurrently(8, () -> {
            boolean isEarlyStay = requestCounter.getAndIncrement() % 2 == 0;
            LocalDate checkInDate = isEarlyStay ? baseDate : baseDate.plusDays(2);
            return bookingService.createBooking(BookingTestFixtures.bookingRequest(
                    roomTypeId, checkInDate, checkInDate.plusDays(3), 1, PaymentMethod.PAY_AT_HOTEL, null), null);
        });

        // Đêm thứ 2 (chồng lấn) chỉ có 4 phòng nên tổng số đơn thành công không thể vượt quá 4.
        assertThat(outcome.successCount()).isEqualTo(PHYSICAL_ROOMS_PER_ROOM_TYPE);
        assertThat(outcome.unexpectedErrorCount()).isZero();
        assertThat(bookingRoomRepository.countOverlappingAssignments(baseDate, baseDate.plusDays(5))).isZero();
    }

    private int availableRooms(Long roomTypeId, LocalDate checkInDate, LocalDate checkOutDate) {
        return availabilityService.getPriceQuote(roomTypeId, checkInDate, checkOutDate, 1).availableRooms();
    }

    private ConcurrentOutcome runConcurrently(int numberOfThreads, Callable<?> task) throws Exception {
        ExecutorService executorService = Executors.newFixedThreadPool(numberOfThreads);
        CountDownLatch readyLatch = new CountDownLatch(numberOfThreads);
        CountDownLatch startLatch = new CountDownLatch(1);
        List<Future<?>> futures = new ArrayList<>();

        for (int threadIndex = 0; threadIndex < numberOfThreads; threadIndex++) {
            futures.add(executorService.submit(() -> {
                readyLatch.countDown();
                startLatch.await();
                return task.call();
            }));
        }

        readyLatch.await(10, TimeUnit.SECONDS);
        startLatch.countDown();

        int successCount = 0;
        int roomUnavailableCount = 0;
        int unexpectedErrorCount = 0;
        for (Future<?> future : futures) {
            try {
                future.get(60, TimeUnit.SECONDS);
                successCount++;
            } catch (java.util.concurrent.ExecutionException executionException) {
                if (executionException.getCause() instanceof RoomUnavailableException) {
                    roomUnavailableCount++;
                } else {
                    unexpectedErrorCount++;
                    executionException.getCause().printStackTrace();
                }
            }
        }
        executorService.shutdown();
        return new ConcurrentOutcome(successCount, roomUnavailableCount, unexpectedErrorCount);
    }

    private record ConcurrentOutcome(int successCount, int roomUnavailableCount, int unexpectedErrorCount) {
    }
}
