package com.stayvibe.booking.service;

import com.stayvibe.booking.dto.BookingResponse;
import com.stayvibe.booking.dto.BookingHistoryItem;
import com.stayvibe.booking.dto.BookingOperationsMetrics;
import com.stayvibe.common.dto.PageResponse;
import com.stayvibe.security.AuthenticatedUser;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import com.stayvibe.booking.dto.CreateBookingRequest;
import com.stayvibe.booking.entity.Booking;
import com.stayvibe.booking.entity.BookingStatus;
import com.stayvibe.booking.entity.PaymentMethod;
import com.stayvibe.booking.entity.PaymentStatus;
import com.stayvibe.booking.event.BookingEvent;
import com.stayvibe.booking.event.BookingEventType;
import com.stayvibe.booking.payment.PaymentGateway;
import com.stayvibe.booking.payment.PaymentRequest;
import com.stayvibe.booking.payment.PaymentResult;
import com.stayvibe.booking.repository.BookingRepository;
import com.stayvibe.common.exception.BusinessRuleException;
import com.stayvibe.common.exception.ResourceNotFoundException;
import com.stayvibe.common.exception.RoomUnavailableException;
import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.HotelStatus;
import com.stayvibe.hotel.entity.Room;
import com.stayvibe.hotel.entity.RoomType;
import com.stayvibe.hotel.repository.RoomRepository;
import com.stayvibe.hotel.repository.RoomTypeRepository;
import com.stayvibe.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Limit;
import org.springframework.lang.Nullable;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

/**
 * Xử lý đặt phòng và chống overbooking.
 *
 * <h2>Chiến lược đồng thời</h2>
 * <ol>
 *   <li><b>Khóa bi quan theo loại phòng</b> – {@code SELECT ... FOR UPDATE} trên dòng room_types. Hai khách cùng
 *       đặt "phòng cuối cùng" sẽ xếp hàng tại đây: người thứ hai chỉ chạy tiếp khi người thứ nhất đã commit
 *       hoặc rollback. Khóa chỉ phủ đúng một loại phòng nên các loại phòng/khách sạn khác vẫn đặt song song.</li>
 *   <li><b>READ_COMMITTED là đủ</b> – PostgreSQL lấy snapshot mới cho từng câu lệnh, nên truy vấn phòng trống
 *       chạy SAU khi giành được khóa luôn thấy booking mà giao dịch trước vừa commit. Không cần SERIALIZABLE
 *       (vốn buộc client phải tự retry khi gặp lỗi serialization).</li>
 *   <li><b>Gán phòng vật lý cụ thể</b> – mỗi booking giữ các dòng booking_rooms trỏ tới phòng thật. Kho phòng trống
 *       được suy ra từ chính dữ liệu này nên không có bộ đếm nào có thể lệch.</li>
 *   <li><b>Ràng buộc EXCLUDE ở PostgreSQL</b> – lớp bảo vệ cuối cùng: kể cả khi có đường ghi khác bỏ qua service này,
 *       database vẫn từ chối hai booking_rooms chồng ngày trên cùng một phòng.</li>
 *   <li><b>Idempotency key</b> – bấm "Thanh toán" hai lần chỉ tạo một đơn.</li>
 * </ol>
 * Vì sao không dùng optimistic locking ({@code @Version})? Với phòng "hot", tỷ lệ xung đột cao khiến đa số
 * giao dịch thất bại và phải retry; khóa bi quan cho thông lượng ổn định hơn và hành vi dễ dự đoán hơn.
 *
 * <h2>Phase 3 – Event-driven</h2>
 * Mọi thay đổi trạng thái phát một {@link BookingEvent} qua ApplicationEventPublisher; {@code BookingEventRelay}
 * chỉ đẩy event lên RabbitMQ <b>sau khi commit</b>. API trả response ngay, việc gửi email / báo lễ tân / hẹn giờ
 * hủy giữ chỗ diễn ra bất đồng bộ ở các consumer.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BookingService {

    private static final int BOOKING_CODE_GENERATION_ATTEMPTS = 5;
    /** Message hẹn giờ có thể tới sớm vài trăm ms so với đồng hồ DB/app – chấp nhận sai lệch nhỏ. */
    private static final Duration EXPIRATION_CLOCK_TOLERANCE = Duration.ofSeconds(5);

    private final RoomTypeRepository roomTypeRepository;
    private final RoomRepository roomRepository;
    private final BookingRepository bookingRepository;
    private final PricingCalculator pricingCalculator;
    private final BookingCodeGenerator bookingCodeGenerator;
    private final PaymentGateway paymentGateway;
    private final UserRepository userRepository;
    private final ApplicationEventPublisher applicationEventPublisher;
    private final BookingAccessPolicy bookingAccessPolicy;
    private final BookingProperties bookingProperties;
    private final Clock clock;

    /**
     * @param customerId id người dùng cục bộ đã đồng bộ từ JWT Keycloak (null chỉ dùng trong test tầng service)
     */
    @Transactional(isolation = Isolation.READ_COMMITTED, timeout = 15)
    public BookingResponse createBooking(CreateBookingRequest request, @Nullable Long customerId) {
        StayPeriod stayPeriod = StayPeriod.of(request.checkInDate(), request.checkOutDate(), clock);

        // Bước 1: xếp hàng trên dòng loại phòng. Từ đây tới lúc commit, không giao dịch nào khác
        // có thể gán phòng của loại phòng này.
        RoomType roomType = roomTypeRepository.findByIdForUpdate(request.roomTypeId())
                .orElseThrow(() -> new ResourceNotFoundException("loại phòng", "id", request.roomTypeId()));

        // Bước 2: kiểm tra idempotency SAU khi có khóa – hai request trùng key chắc chắn cùng loại phòng
        // nên request thứ hai sẽ thấy đơn mà request thứ nhất vừa commit.
        Optional<Booking> existingBooking = bookingRepository.findByIdempotencyKey(request.idempotencyKey());
        if (existingBooking.isPresent()) {
            Booking duplicate = existingBooking.get();
            Long ownerId = duplicate.getCustomer() == null ? null : duplicate.getCustomer().getId();
            if (!Objects.equals(ownerId, customerId) || !matchesRequestedStay(duplicate, request)) {
                throw new BusinessRuleException("IDEMPOTENCY_KEY_CONFLICT", "Yêu cầu đặt phòng không hợp lệ, vui lòng tải lại trang");
            }
            log.info("Nhận lại request trùng idempotency key, trả về đơn {}", duplicate.getBookingCode());
            return BookingResponse.fromEntity(duplicate);
        }

        Hotel hotel = roomType.getHotel();
        validateBookable(hotel, roomType, request);

        // Bước 3: tìm phòng trống – truy vấn này chạy sau khi giành khóa nên thấy dữ liệu mới nhất.
        List<Room> availableRooms = roomRepository.findAvailableRooms(
                roomType.getId(), stayPeriod.checkInDate(), stayPeriod.checkOutDate(), Limit.of(request.numberOfRooms()));
        if (availableRooms.size() < request.numberOfRooms()) {
            throw new RoomUnavailableException(request.numberOfRooms(), availableRooms.size());
        }

        // Bước 4: tạo đơn với giá chụp tại thời điểm đặt và gán phòng.
        PriceBreakdown priceBreakdown = pricingCalculator.calculate(
                roomType.getBasePrice(), stayPeriod.numberOfNights(), request.numberOfRooms());
        Booking booking = buildBooking(request, hotel, roomType, stayPeriod, priceBreakdown);
        if (customerId != null) {
            booking.setCustomer(userRepository.getReferenceById(customerId));
        }
        availableRooms.forEach(booking::assignRoom);

        // Bước 5: thanh toán. Nếu bị từ chối, exception làm rollback toàn bộ – phòng không bị giữ.
        // Với cổng thật, nên tách thành "giữ phòng có hạn (HOLD) → chuyển sang cổng → webhook xác nhận"
        // để không giữ khóa DB trong lúc chờ mạng.
        PaymentResult paymentResult = paymentGateway.processPayment(new PaymentRequest(
                booking.getBookingCode(),
                request.paymentMethod(),
                priceBreakdown.totalAmount(),
                booking.getCurrency(),
                request.card() == null ? null : request.card().cardholderName(),
                booking.getCardLastFourDigits()
        ));
        booking.setPaymentStatus(paymentResult.paymentStatus());
        booking.setPaymentTransactionReference(paymentResult.transactionReference());

        // Bước 6: chuyển khoản ngân hàng chưa thu được tiền ngay -> GIỮ CHỖ có thời hạn. Phòng vẫn gán cho đơn
        // (không ai đặt mất được); hết hạn mà chưa thanh toán thì worker RabbitMQ mở lại phòng.
        if (request.paymentMethod() == PaymentMethod.BANK_TRANSFER && paymentResult.paymentStatus() == PaymentStatus.UNPAID) {
            booking.holdUntil(clock.instant().plus(bookingProperties.holdDuration()));
        }

        Booking savedBooking = bookingRepository.save(booking);
        log.info("Tạo đơn {} [{}] – khách sạn {} – {} phòng {} – {} → {}",
                savedBooking.getBookingCode(), savedBooking.getStatus(), hotel.getId(), request.numberOfRooms(),
                roomType.getName(), stayPeriod.checkInDate(), stayPeriod.checkOutDate());

        // Bước 7: phát event – chỉ thực sự lên RabbitMQ khi giao dịch commit (BookingEventRelay).
        publish(BookingEventType.BOOKING_CREATED, savedBooking);
        return BookingResponse.fromEntity(savedBooking);
    }

    /**
     * Người không có quyền nhận 404 (không phải 403) để không lộ việc một mã đặt phòng có tồn tại.
     */
    @Transactional(readOnly = true)
    public PageResponse<BookingHistoryItem> getCustomerBookings(Authentication authentication, BookingStatus status,
                                                               int page, int size) {
        AuthenticatedUser caller = AuthenticatedUser.from(authentication);
        var rows = bookingRepository.findCustomerBookings(caller.subject(), caller.emailVerified() ? caller.email() : null,
                status, PageRequest.of(Math.max(0, page), Math.clamp(size, 1, 50),
                        Sort.by(Sort.Direction.DESC, "createdAt", "id")));
        return PageResponse.from(rows, BookingHistoryItem::fromEntity);
    }

    @Transactional(readOnly = true)
    public BookingResponse getBooking(String bookingCode, Authentication viewer) {
        Booking booking = bookingRepository.findByBookingCode(normalizeBookingCode(bookingCode))
                .filter(found -> bookingAccessPolicy.canView(viewer, found))
                .orElseThrow(() -> new ResourceNotFoundException("đơn đặt phòng", "mã", bookingCode));
        return BookingResponse.fromEntity(booking);
    }

    @Transactional(readOnly = true)
    public PageResponse<BookingResponse> searchOperationsBookings(Long hotelId, BookingStatus status,
                                                                  String search, int page, int size) {
        String term = search == null ? "" : search.strip().toLowerCase(Locale.ROOT);
        var rows = bookingRepository.searchOperationsBookings(hotelId, status, term,
                PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 50), Sort.by(Sort.Direction.DESC, "createdAt", "id")));
        return PageResponse.from(rows, BookingResponse::fromEntity);
    }

    @Transactional(readOnly = true)
    public BookingOperationsMetrics getOperationsMetrics(Long hotelId) {
        return bookingRepository.getOperationsMetrics(hotelId, LocalDate.now(clock),
                BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN);
    }

    @Transactional
    public BookingResponse changeStayStatus(String bookingCode, BookingStatus target, Authentication operator) {
        Booking booking = lockBooking(bookingCode);
        if (!bookingAccessPolicy.canOperate(operator, booking)) {
            throw new ResourceNotFoundException("đơn đặt phòng", "mã", bookingCode);
        }
        LocalDate today = LocalDate.now(clock);
        BookingEventType event;
        switch (target) {
            case CHECKED_IN -> {
                if (booking.getStatus() != BookingStatus.CONFIRMED || today.isBefore(booking.getCheckInDate())
                        || !today.isBefore(booking.getCheckOutDate())) {
                    throw invalidStayTransition();
                }
                booking.checkIn(clock.instant());
                event = BookingEventType.BOOKING_CHECKED_IN;
            }
            case CHECKED_OUT -> {
                if (booking.getStatus() != BookingStatus.CHECKED_IN) {
                    throw invalidStayTransition();
                }
                booking.checkOut(clock.instant());
                event = BookingEventType.BOOKING_CHECKED_OUT;
            }
            case NO_SHOW -> {
                if (booking.getStatus() != BookingStatus.CONFIRMED || !today.isAfter(booking.getCheckInDate())) {
                    throw invalidStayTransition();
                }
                booking.markNoShow();
                event = BookingEventType.BOOKING_NO_SHOW;
            }
            default -> throw invalidStayTransition();
        }
        publish(event, booking);
        return BookingResponse.fromEntity(booking);
    }

    private static BusinessRuleException invalidStayTransition() {
        return new BusinessRuleException("INVALID_STAY_TRANSITION", "Trạng thái hoặc ngày lưu trú không cho phép thao tác này");
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getRecentBookingsOfHotel(Long hotelId) {
        return bookingRepository.findTop50ByHotelIdOrderByCreatedAtDesc(hotelId).stream()
                .map(BookingResponse::fromEntity)
                .toList();
    }

    /**
     * Hủy đơn khi chưa tới ngày nhận phòng – chủ đơn hoặc nhân sự vận hành chi nhánh. Không cần khóa loại phòng:
     * việc hủy chỉ làm TĂNG kho trống, không thể gây overbooking. Khóa dòng booking để không đua với worker hết hạn.
     */
    @Transactional
    public BookingResponse cancelBooking(String bookingCode, Authentication requester) {
        Booking booking = lockBooking(bookingCode);
        if (!bookingAccessPolicy.canView(requester, booking)) {
            throw new ResourceNotFoundException("đơn đặt phòng", "mã", bookingCode);
        }
        if (booking.getStatus() != BookingStatus.CONFIRMED && booking.getStatus() != BookingStatus.PENDING_PAYMENT) {
            throw new BusinessRuleException("BOOKING_NOT_CANCELLABLE", "Đơn đặt phòng này không thể hủy");
        }
        if (!booking.getCheckInDate().isAfter(LocalDate.now(clock))) {
            throw new BusinessRuleException("CANCELLATION_DEADLINE_PASSED", "Đã quá hạn hủy miễn phí cho đơn này");
        }

        booking.cancel(clock.instant());
        publish(BookingEventType.BOOKING_CANCELLED, booking);
        return BookingResponse.fromEntity(booking);
    }

    /**
     * Lễ tân/kế toán xác nhận đã nhận chuyển khoản trong thời hạn giữ chỗ.
     */
    @Transactional
    public BookingResponse confirmBankTransfer(String bookingCode, Authentication operator) {
        Booking booking = lockBooking(bookingCode);
        if (!bookingAccessPolicy.canOperate(operator, booking)) {
            throw new ResourceNotFoundException("đơn đặt phòng", "mã", bookingCode);
        }
        if (booking.getStatus() != BookingStatus.PENDING_PAYMENT) {
            throw new BusinessRuleException("BOOKING_NOT_PENDING_PAYMENT", "Đơn này không ở trạng thái chờ thanh toán");
        }
        if (booking.isHoldExpiredAt(clock.instant())) {
            throw new BusinessRuleException("HOLD_EXPIRED", "Đơn đã quá hạn giữ chỗ, vui lòng tạo đơn mới cho khách");
        }

        booking.confirmPayment("BANK-" + UUID.randomUUID().toString().substring(0, 13).toUpperCase(Locale.ROOT));
        log.info("Xác nhận chuyển khoản cho đơn {} bởi {}", booking.getBookingCode(), operator.getName());
        publish(BookingEventType.BOOKING_PAYMENT_CONFIRMED, booking);
        return BookingResponse.fromEntity(booking);
    }

    /**
     * Worker hết hạn giữ chỗ (consumer booking.expiration.queue và BookingHoldSweeper) gọi vào đây.
     * <b>Idempotent</b>: RabbitMQ giao message "ít nhất một lần" và sweeper có thể chạy trùng, nên mọi lần gọi
     * sau lần đầu (hoặc khi khách đã thanh toán/hủy) đều không làm gì.
     *
     * @return true nếu lần gọi này thực sự hủy giữ chỗ
     */
    @Transactional
    public boolean expireHold(String bookingCode) {
        Optional<Booking> lockedBooking = bookingRepository.findByBookingCodeForUpdate(normalizeBookingCode(bookingCode));
        if (lockedBooking.isEmpty()) {
            log.warn("Bỏ qua hết hạn giữ chỗ: không tìm thấy đơn {}", bookingCode);
            return false;
        }
        Booking booking = lockedBooking.get();
        Instant now = clock.instant();
        if (!booking.isHoldExpiredAt(now.plus(EXPIRATION_CLOCK_TOLERANCE))) {
            log.debug("Đơn {} không cần hủy giữ chỗ (trạng thái {}, hạn {})",
                    booking.getBookingCode(), booking.getStatus(), booking.getHoldExpiresAt());
            return false;
        }

        booking.expireHold(now);
        log.info("Hết hạn giữ chỗ đơn {} – trả {} phòng về kho", booking.getBookingCode(), booking.getNumberOfRooms());
        publish(BookingEventType.BOOKING_EXPIRED, booking);
        return true;
    }

    @Transactional(readOnly = true)
    public boolean isConfirmationEmailSent(String bookingCode) {
        return bookingRepository.isConfirmationEmailSent(bookingCode).orElse(false);
    }

    @Transactional
    public void markConfirmationEmailSent(String bookingCode) {
        bookingRepository.markConfirmationEmailSent(bookingCode, clock.instant());
    }

    private Booking lockBooking(String bookingCode) {
        return bookingRepository.findByBookingCodeForUpdate(normalizeBookingCode(bookingCode))
                .orElseThrow(() -> new ResourceNotFoundException("đơn đặt phòng", "mã", bookingCode));
    }

    private static boolean matchesRequestedStay(Booking booking, CreateBookingRequest request) {
        return booking.getRoomType().getId().equals(request.roomTypeId())
                && booking.getCheckInDate().equals(request.checkInDate())
                && booking.getCheckOutDate().equals(request.checkOutDate())
                && booking.getNumberOfRooms().equals(request.numberOfRooms())
                && booking.getAdults().equals(request.adults())
                && booking.getChildren() == request.childrenOrZero()
                && booking.getPaymentMethod() == request.paymentMethod()
                && booking.getGuestEmail().equalsIgnoreCase(request.guest().email().strip());
    }

    private void publish(BookingEventType type, Booking booking) {
        applicationEventPublisher.publishEvent(BookingEvent.of(type, booking, clock.instant()));
    }

    private void validateBookable(Hotel hotel, RoomType roomType, CreateBookingRequest request) {
        if (hotel.getStatus() != HotelStatus.ACTIVE || !roomType.isActive()) {
            throw new BusinessRuleException("ROOM_TYPE_NOT_BOOKABLE", "Loại phòng này hiện không nhận đặt");
        }
        int numberOfRooms = request.numberOfRooms();
        if (request.adults() < numberOfRooms) {
            throw new BusinessRuleException("ADULT_REQUIRED_PER_ROOM", "Mỗi phòng cần có ít nhất một người lớn");
        }
        if (request.adults() > roomType.getMaxAdults() * numberOfRooms) {
            throw new BusinessRuleException("TOO_MANY_ADULTS",
                    "%d phòng %s chỉ phù hợp tối đa %d người lớn"
                            .formatted(numberOfRooms, roomType.getName(), roomType.getMaxAdults() * numberOfRooms));
        }
        if (request.adults() + request.childrenOrZero() > roomType.getMaxOccupancy() * numberOfRooms) {
            throw new BusinessRuleException("TOO_MANY_GUESTS",
                    "Số khách vượt quá sức chứa của %d phòng đã chọn".formatted(numberOfRooms));
        }
    }

    private Booking buildBooking(
            CreateBookingRequest request,
            Hotel hotel,
            RoomType roomType,
            StayPeriod stayPeriod,
            PriceBreakdown priceBreakdown
    ) {
        return Booking.builder()
                .bookingCode(generateUniqueBookingCode())
                .idempotencyKey(request.idempotencyKey())
                .hotel(hotel)
                .roomType(roomType)
                .checkInDate(stayPeriod.checkInDate())
                .checkOutDate(stayPeriod.checkOutDate())
                .numberOfNights(stayPeriod.numberOfNights())
                .numberOfRooms(request.numberOfRooms())
                .adults(request.adults())
                .children(request.childrenOrZero())
                .guestFullName(request.guest().fullName().trim())
                .guestEmail(request.guest().email().trim().toLowerCase(Locale.ROOT))
                .guestPhoneNumber(request.guest().phoneNumber().trim())
                .specialRequests(blankToNull(request.specialRequests()))
                .estimatedArrivalTime(blankToNull(request.estimatedArrivalTime()))
                .nightlyRate(priceBreakdown.nightlyRate())
                .subtotalAmount(priceBreakdown.subtotalAmount())
                .serviceChargeAmount(priceBreakdown.serviceChargeAmount())
                .valueAddedTaxAmount(priceBreakdown.valueAddedTaxAmount())
                .totalAmount(priceBreakdown.totalAmount())
                .status(BookingStatus.CONFIRMED)
                .paymentMethod(request.paymentMethod())
                .cardLastFourDigits(request.card() == null ? null : request.card().lastFourDigits())
                .build();
    }

    private String generateUniqueBookingCode() {
        for (int attempt = 0; attempt < BOOKING_CODE_GENERATION_ATTEMPTS; attempt++) {
            String bookingCode = bookingCodeGenerator.generate();
            if (!bookingRepository.existsByBookingCode(bookingCode)) {
                return bookingCode;
            }
        }
        throw new IllegalStateException("Không thể sinh mã đặt phòng duy nhất");
    }

    private static String normalizeBookingCode(String bookingCode) {
        return bookingCode == null ? "" : bookingCode.trim().toUpperCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
