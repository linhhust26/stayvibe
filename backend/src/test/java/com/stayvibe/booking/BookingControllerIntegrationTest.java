package com.stayvibe.booking;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.stayvibe.booking.dto.CreateBookingRequest;
import com.stayvibe.booking.entity.PaymentMethod;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.hotel.repository.RoomTypeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import com.stayvibe.user.repository.UserRepository;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BookingControllerIntegrationTest {

    private static final RequestPostProcessor CUSTOMER = BookingTestFixtures.customer(
            "11111111-1111-1111-1111-111111111111", "test@stayvibe.vn");
    private static final RequestPostProcessor ANOTHER_CUSTOMER = BookingTestFixtures.customer(
            "22222222-2222-2222-2222-222222222222", "other@stayvibe.vn");
    /** Khớp tài khoản seed staff@stayvibe.vn (phân công chi nhánh đầu tiên) theo email. */
    private static final RequestPostProcessor FRONT_DESK_STAFF = BookingTestFixtures.keycloakUser(
            "33333333-3333-3333-3333-333333333333", "staff@stayvibe.vn", "STAFF");
    private static final RequestPostProcessor UNRELATED_VENDOR = BookingTestFixtures.keycloakUser(
            "44444444-4444-4444-4444-444444444444", "vendor.highland@stayvibe.vn", "VENDOR");

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private HotelRepository hotelRepository;

    @Autowired
    private RoomTypeRepository roomTypeRepository;

    @Test
    void customerHistoryShowsOnlyOwnedBookingsAndFiltersByStatus() throws Exception {
        Long roomType = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, "may-homestay-sa-pa");
        LocalDate date = LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(12);
        String code = readJson(postBooking(BookingTestFixtures.bookingRequest(
                roomType, date, date.plusDays(2), 1, PaymentMethod.PAY_AT_HOTEL, null))
                .andExpect(status().isCreated())).get("bookingCode").asText();

        mockMvc.perform(get("/api/v1/bookings").with(CUSTOMER).param("status", "CONFIRMED").param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.bookingCode == '%s')]".formatted(code), hasSize(1)));
        mockMvc.perform(get("/api/v1/bookings").with(ANOTHER_CUSTOMER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.bookingCode == '%s')]".formatted(code), hasSize(0)));
        mockMvc.perform(get("/api/v1/bookings").with(FRONT_DESK_STAFF)).andExpect(status().isForbidden());
    }

    @Test
    void assignedStaffCompletesStayAndOnlyOwnerCanReviewOnce() throws Exception {
        Long hotelId = BookingTestFixtures.findHotelIdBySlug(hotelRepository, "lotus-grand-ha-noi");
        Long roomType = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, "lotus-grand-ha-noi");
        LocalDate today = LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
        String code = readJson(postBooking(BookingTestFixtures.bookingRequest(
                roomType, today, today.plusDays(2), 1, PaymentMethod.PAY_AT_HOTEL, null))
                .andExpect(status().isCreated())).get("bookingCode").asText();
        String staff = "/api/v1/staff/bookings/" + code + "/stay-status";
        String review = "/api/v1/bookings/" + code + "/review";
        String document = """
                {"title":"Kỳ nghỉ tốt","content":"Phục vụ chu đáo","travelerType":"FAMILY",
                 "overallRating":9,"cleanlinessRating":9,"locationRating":8,"serviceRating":9,"valueRating":8}
                """;
        mockMvc.perform(post(review).with(CUSTOMER).contentType(MediaType.APPLICATION_JSON).content(document))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errorCode", is("STAY_NOT_COMPLETED")));
        mockMvc.perform(post(staff).with(UNRELATED_VENDOR).param("status", "CHECKED_IN")).andExpect(status().isNotFound());
        mockMvc.perform(post(staff).with(FRONT_DESK_STAFF).param("status", "NO_SHOW")).andExpect(status().isBadRequest());
        mockMvc.perform(post(staff).with(FRONT_DESK_STAFF).param("status", "CHECKED_IN"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status", is("CHECKED_IN")));
        mockMvc.perform(get("/api/v1/staff/hotels/" + hotelId + "/booking-metrics").with(FRONT_DESK_STAFF))
                .andExpect(status().isOk()).andExpect(jsonPath("$.checkedIn", is(1)));
        mockMvc.perform(get("/api/v1/staff/hotels/" + hotelId + "/bookings/search").with(FRONT_DESK_STAFF).param("q", code))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].bookingCode", is(code)));
        mockMvc.perform(post(staff).with(FRONT_DESK_STAFF).param("status", "CHECKED_OUT"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.paymentStatus", is("PAID")));
        mockMvc.perform(get(review).with(ANOTHER_CUSTOMER)).andExpect(status().isNotFound());
        mockMvc.perform(post(review).with(CUSTOMER).contentType(MediaType.APPLICATION_JSON).content(document))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.title", is("Kỳ nghỉ tốt")));
        mockMvc.perform(post(review).with(CUSTOMER).contentType(MediaType.APPLICATION_JSON).content(document))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errorCode", is("REVIEW_ALREADY_SUBMITTED")));
        mockMvc.perform(get(review).with(CUSTOMER)).andExpect(status().isOk()).andExpect(jsonPath("$.submitted", is(true)));
    }

    @Test
    void quoteAppliesServiceChargeThenValueAddedTax() throws Exception {
        Long roomTypeId = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, "may-homestay-sa-pa");
        LocalDate checkInDate = LocalDate.now().plusDays(30);

        // 450.000 × 2 đêm = 900.000; phí dịch vụ 5% = 45.000; VAT 8% × 945.000 = 75.600; tổng 1.020.600
        mockMvc.perform(get("/api/v1/bookings/quote")
                        .param("roomTypeId", roomTypeId.toString())
                        .param("checkInDate", checkInDate.toString())
                        .param("checkOutDate", checkInDate.plusDays(2).toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableRooms", is(4)))
                .andExpect(jsonPath("$.price.subtotalAmount", is(900000)))
                .andExpect(jsonPath("$.price.serviceChargeAmount", is(45000)))
                .andExpect(jsonPath("$.price.valueAddedTaxAmount", is(75600)))
                .andExpect(jsonPath("$.price.totalAmount", is(1020600)));
    }

    @Test
    void bookingReducesAvailabilityAndCanBeRetrievedAndCancelled() throws Exception {
        String hotelSlug = "highland-pine-da-lat";
        Long hotelId = BookingTestFixtures.findHotelIdBySlug(hotelRepository, hotelSlug);
        Long roomTypeId = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, hotelSlug);
        LocalDate checkInDate = LocalDate.now().plusDays(40);
        LocalDate checkOutDate = checkInDate.plusDays(2);

        assertThat(availableRoomsOf(hotelId, roomTypeId, checkInDate, checkOutDate)).isEqualTo(4);

        JsonNode booking = readJson(postBooking(BookingTestFixtures.bookingRequest(
                roomTypeId, checkInDate, checkOutDate, 2, PaymentMethod.CREDIT_CARD, "4242"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bookingCode", matchesPattern("^SV-[2-9A-HJKMNP-Z]{8}$")))
                .andExpect(jsonPath("$.status", is("CONFIRMED")))
                .andExpect(jsonPath("$.paymentStatus", is("PAID")))
                .andExpect(jsonPath("$.cardLastFourDigits", is("4242"))));
        String bookingCode = booking.get("bookingCode").asText();

        assertThat(availableRoomsOf(hotelId, roomTypeId, checkInDate, checkOutDate)).isEqualTo(2);
        // Khoảng ngày liền kề (nhận phòng đúng ngày khách trước trả phòng) không bị ảnh hưởng.
        assertThat(availableRoomsOf(hotelId, roomTypeId, checkOutDate, checkOutDate.plusDays(1))).isEqualTo(4);

        mockMvc.perform(get("/api/v1/bookings/" + bookingCode.toLowerCase()).with(CUSTOMER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hotel.slug", is(hotelSlug)))
                .andExpect(jsonPath("$.numberOfRooms", is(2)));

        // Khách khác không xem/hủy được – nhận 404 để không lộ sự tồn tại của mã đặt phòng.
        mockMvc.perform(get("/api/v1/bookings/" + bookingCode).with(ANOTHER_CUSTOMER))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/v1/bookings/" + bookingCode + "/cancel").with(ANOTHER_CUSTOMER))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/v1/bookings/" + bookingCode + "/cancel").with(CUSTOMER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("CANCELLED")))
                .andExpect(jsonPath("$.paymentStatus", is("REFUNDED")));

        assertThat(availableRoomsOf(hotelId, roomTypeId, checkInDate, checkOutDate)).isEqualTo(4);
    }

    @Test
    void resubmittingWithSameIdempotencyKeyReturnsTheSameBooking() throws Exception {
        Long roomTypeId = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, "bay-view-ha-long");
        LocalDate checkInDate = LocalDate.now().plusDays(50);
        CreateBookingRequest request = BookingTestFixtures.bookingRequest(
                roomTypeId, checkInDate, checkInDate.plusDays(1), 1, PaymentMethod.BANK_TRANSFER, null);

        String firstBookingCode = readJson(postBooking(request).andExpect(status().isCreated())).get("bookingCode").asText();
        String secondBookingCode = readJson(postBooking(request).andExpect(status().isCreated())).get("bookingCode").asText();

        assertThat(secondBookingCode).isEqualTo(firstBookingCode);
    }

    @Test
    void declinedPaymentRollsBackAndKeepsRoomAvailable() throws Exception {
        String hotelSlug = "lotus-boutique-pho-co";
        Long hotelId = BookingTestFixtures.findHotelIdBySlug(hotelRepository, hotelSlug);
        Long roomTypeId = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, hotelSlug);
        LocalDate checkInDate = LocalDate.now().plusDays(60);

        postBooking(BookingTestFixtures.bookingRequest(
                roomTypeId, checkInDate, checkInDate.plusDays(2), 1, PaymentMethod.CREDIT_CARD, "0002"))
                .andExpect(status().isPaymentRequired())
                .andExpect(jsonPath("$.errorCode", is("PAYMENT_DECLINED")));

        assertThat(availableRoomsOf(hotelId, roomTypeId, checkInDate, checkInDate.plusDays(2))).isEqualTo(4);
    }

    @Test
    void requestingMoreRoomsThanAvailableReturnsConflict() throws Exception {
        Long roomTypeId = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, "ocean-pearl-city-da-nang");
        LocalDate checkInDate = LocalDate.now().plusDays(70);

        postBooking(BookingTestFixtures.bookingRequest(
                roomTypeId, checkInDate, checkInDate.plusDays(1), 5, PaymentMethod.PAY_AT_HOTEL, null))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode", is("ROOM_UNAVAILABLE")));
    }

    @Test
    void invalidRequestsAreRejected() throws Exception {
        Long roomTypeId = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, "ocean-pearl-city-da-nang");
        LocalDate yesterday = LocalDate.now().minusDays(1);

        postBooking(BookingTestFixtures.bookingRequest(
                roomTypeId, yesterday, yesterday.plusDays(2), 1, PaymentMethod.PAY_AT_HOTEL, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode", is("CHECK_IN_IN_PAST")));

        LocalDate future = LocalDate.now().plusDays(80);
        postBooking(BookingTestFixtures.bookingRequest(
                roomTypeId, future, future.plusDays(2), 1, PaymentMethod.CREDIT_CARD, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode", is("VALIDATION_FAILED")));

        CreateBookingRequest tooManyGuests = new CreateBookingRequest(
                "idempotency-key-too-many-guests", roomTypeId, future, future.plusDays(1), 1, 3, 0,
                new CreateBookingRequest.GuestInformation("Khách", "khach@stayvibe.vn", "0901234567"),
                null, null, PaymentMethod.PAY_AT_HOTEL, null);
        postBooking(tooManyGuests)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode", is("TOO_MANY_ADULTS")));

        mockMvc.perform(get("/api/v1/bookings/SV-KHONGCO1").with(CUSTOMER))
                .andExpect(status().isNotFound());
    }

    @Test
    void bookingRequiresValidKeycloakTokenWithCustomerRole() throws Exception {
        Long roomTypeId = BookingTestFixtures.findCheapestRoomTypeId(hotelRepository, roomTypeRepository, "ocean-pearl-city-da-nang");
        LocalDate checkInDate = LocalDate.now().plusDays(85);
        String body = objectMapper.writeValueAsString(BookingTestFixtures.bookingRequest(
                roomTypeId, checkInDate, checkInDate.plusDays(1), 1, PaymentMethod.PAY_AT_HOTEL, null));

        mockMvc.perform(post("/api/v1/bookings").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode", is("UNAUTHENTICATED")));

        mockMvc.perform(post("/api/v1/bookings").with(FRONT_DESK_STAFF).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode", is("ACCESS_DENIED")));

        mockMvc.perform(get("/api/v1/bookings/SV-KHONGCO1"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void bankTransferHoldsRoomsUntilFrontDeskConfirmsPayment() throws Exception {
        Long staffHotelId = userRepository.findByEmailIgnoreCase("staff@stayvibe.vn").orElseThrow().getAssignedHotel().getId();
        Long roomTypeId = roomTypeRepository.findAllByHotelIdAndActiveTrueOrderByBasePriceAsc(staffHotelId).getFirst().getId();
        LocalDate checkInDate = LocalDate.now().plusDays(120);
        LocalDate checkOutDate = checkInDate.plusDays(2);
        int roomsBefore = availableRoomsOf(staffHotelId, roomTypeId, checkInDate, checkOutDate);

        String bookingCode = readJson(postBooking(BookingTestFixtures.bookingRequest(
                roomTypeId, checkInDate, checkOutDate, 1, PaymentMethod.BANK_TRANSFER, null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("PENDING_PAYMENT")))
                .andExpect(jsonPath("$.paymentStatus", is("UNPAID")))
                .andExpect(jsonPath("$.holdExpiresAt", notNullValue())))
                .get("bookingCode").asText();

        // Đơn giữ chỗ vẫn chiếm phòng.
        assertThat(availableRoomsOf(staffHotelId, roomTypeId, checkInDate, checkOutDate)).isEqualTo(roomsBefore - 1);

        // Lễ tân chi nhánh xem được đơn và danh sách đơn của chi nhánh; vendor không sở hữu khách sạn thì không.
        mockMvc.perform(get("/api/v1/bookings/" + bookingCode).with(FRONT_DESK_STAFF)).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/staff/hotels/" + staffHotelId + "/bookings").with(FRONT_DESK_STAFF))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].bookingCode", is(bookingCode)));
        mockMvc.perform(get("/api/v1/staff/hotels/" + staffHotelId + "/bookings").with(UNRELATED_VENDOR))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/staff/bookings/" + bookingCode + "/confirm-payment").with(UNRELATED_VENDOR))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/v1/staff/bookings/" + bookingCode + "/confirm-payment").with(CUSTOMER))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/staff/bookings/" + bookingCode + "/confirm-payment").with(FRONT_DESK_STAFF))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("CONFIRMED")))
                .andExpect(jsonPath("$.paymentStatus", is("PAID")))
                .andExpect(jsonPath("$.holdExpiresAt", nullValue()));

        mockMvc.perform(post("/api/v1/staff/bookings/" + bookingCode + "/confirm-payment").with(FRONT_DESK_STAFF))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode", is("BOOKING_NOT_PENDING_PAYMENT")));
    }

    @Test
    void currentUserEndpointSynchronizesKeycloakAccount() throws Exception {
        mockMvc.perform(get("/api/v1/me").with(FRONT_DESK_STAFF))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email", is("staff@stayvibe.vn")))
                .andExpect(jsonPath("$.keycloakId", is("33333333-3333-3333-3333-333333333333")))
                .andExpect(jsonPath("$.roles[0]", is("STAFF")))
                .andExpect(jsonPath("$.operableHotels", hasSize(1)));

        mockMvc.perform(get("/api/v1/me").with(BookingTestFixtures.customer("55555555-5555-5555-5555-555555555555", "new.user@stayvibe.vn")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email", is("new.user@stayvibe.vn")))
                .andExpect(jsonPath("$.operableHotels", hasSize(0)));
    }

    @Test
    void availabilityEndpointListsRoomTypesWithPricing() throws Exception {
        Long hotelId = BookingTestFixtures.findHotelIdBySlug(hotelRepository, "lotus-grand-ha-noi");
        LocalDate checkInDate = LocalDate.now().plusDays(90);

        mockMvc.perform(get("/api/v1/hotels/" + hotelId + "/availability")
                        .param("checkInDate", checkInDate.toString())
                        .param("checkOutDate", checkInDate.plusDays(3).toString())
                        .param("adults", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.numberOfNights", is(3)))
                .andExpect(jsonPath("$.roomTypes", hasSize(3)))
                .andExpect(jsonPath("$.roomTypes[0].minimumRoomsForGuests", is(3)))
                .andExpect(jsonPath("$.roomTypes[2].minimumRoomsForGuests", is(1)));

        mockMvc.perform(get("/api/v1/hotels/" + hotelId + "/availability")
                        .param("checkInDate", checkInDate.toString())
                        .param("checkOutDate", checkInDate.toString()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode", is("INVALID_STAY_RANGE")));
    }

    @Test
    void reviewEndpointsReturnPageAndSummary() throws Exception {
        Long hotelId = BookingTestFixtures.findHotelIdBySlug(hotelRepository, "lotus-grand-ha-noi");

        mockMvc.perform(get("/api/v1/hotels/" + hotelId + "/reviews").param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(5)))
                .andExpect(jsonPath("$.totalElements", is(8)));

        mockMvc.perform(get("/api/v1/hotels/" + hotelId + "/reviews/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categoryScores", hasSize(4)))
                .andExpect(jsonPath("$.ratingDistribution", hasSize(5)));
    }

    private ResultActions postBooking(CreateBookingRequest request) throws Exception {
        return mockMvc.perform(post("/api/v1/bookings")
                .with(CUSTOMER)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)));
    }

    private JsonNode readJson(ResultActions resultActions) throws Exception {
        return objectMapper.readTree(resultActions.andReturn().getResponse().getContentAsString());
    }

    private int availableRoomsOf(Long hotelId, Long roomTypeId, LocalDate checkInDate, LocalDate checkOutDate) throws Exception {
        JsonNode availability = readJson(mockMvc.perform(get("/api/v1/hotels/" + hotelId + "/availability")
                        .param("checkInDate", checkInDate.toString())
                        .param("checkOutDate", checkOutDate.toString()))
                .andExpect(status().isOk()));
        for (JsonNode roomType : availability.get("roomTypes")) {
            if (roomType.get("roomTypeId").asLong() == roomTypeId) {
                return roomType.get("availableRooms").asInt();
            }
        }
        throw new IllegalStateException("Không tìm thấy loại phòng " + roomTypeId);
    }
}
