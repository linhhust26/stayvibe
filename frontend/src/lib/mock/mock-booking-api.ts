import "server-only";

import { addDays, differenceInCalendarDays, parseISO, startOfToday } from "date-fns";
import { ApiError } from "@/lib/api/http-client";
import type {
  Booking,
  CreateBookingRequest,
  HotelAvailability,
  PriceBreakdown,
  PriceQuote,
  RoomTypeAvailability,
} from "@/types/booking";
import type { HotelDetail, RoomType } from "@/types/hotel";
import { MOCK_HOTEL_DETAILS } from "./mock-data";

/**
 * Giả lập BookingService/AvailabilityService ở backend với cùng quy tắc nghiệp vụ và công thức giá.
 * Dữ liệu đơn lưu trong bộ nhớ của tiến trình Next.js (mất khi khởi động lại server).
 * Không mô phỏng khóa đồng thời – phần đó chỉ có ý nghĩa ở backend thật.
 */

const PHYSICAL_ROOMS_PER_ROOM_TYPE = 4;
const MAXIMUM_NIGHTS = 30;
const MAXIMUM_DAYS_IN_ADVANCE = 365;
const SERVICE_CHARGE_RATE = 0.05;
const VALUE_ADDED_TAX_RATE = 0.08;
const DECLINED_TEST_CARD_SUFFIX = "0002";
const BOOKING_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
/** Giống application.booking.hold-duration của backend. */
const HOLD_DURATION_MILLISECONDS = 15 * 60 * 1000;

interface MockBookingStore {
  bookingsByCode: Map<string, Booking>;
  bookingCodesByIdempotencyKey: Map<string, string>;
}

// Gắn vào globalThis để store không bị tạo lại mỗi lần hot reload trong môi trường dev.
const globalStore = globalThis as typeof globalThis & { stayVibeMockBookingStore?: MockBookingStore };
const store: MockBookingStore = (globalStore.stayVibeMockBookingStore ??= {
  bookingsByCode: new Map(),
  bookingCodesByIdempotencyKey: new Map(),
});

/**
 * Mô phỏng worker hết hạn giữ chỗ của backend: đơn PENDING_PAYMENT quá hạn được chuyển EXPIRED khi đọc tới.
 */
function expireIfOverdue(booking: Booking): Booking {
  if (booking.status === "PENDING_PAYMENT" && booking.holdExpiresAt && Date.parse(booking.holdExpiresAt) <= Date.now()) {
    booking.status = "EXPIRED";
    booking.cancelledAt = new Date().toISOString();
  }
  return booking;
}

function holdsRooms(booking: Booking): boolean {
  const status = expireIfOverdue(booking).status;
  return status === "CONFIRMED" || status === "PENDING_PAYMENT";
}

function businessError(errorCode: string, message: string, status = 400): ApiError {
  return new ApiError(status, message, errorCode);
}

function validateStayPeriod(checkInDate: string, checkOutDate: string): number {
  const today = startOfToday();
  const checkIn = parseISO(checkInDate);
  const checkOut = parseISO(checkOutDate);
  if (checkIn < today) {
    throw businessError("CHECK_IN_IN_PAST", "Ngày nhận phòng không được ở trong quá khứ");
  }
  const numberOfNights = differenceInCalendarDays(checkOut, checkIn);
  if (numberOfNights <= 0) {
    throw businessError("INVALID_STAY_RANGE", "Ngày trả phòng phải sau ngày nhận phòng");
  }
  if (numberOfNights > MAXIMUM_NIGHTS) {
    throw businessError("STAY_TOO_LONG", `Mỗi đơn chỉ được đặt tối đa ${MAXIMUM_NIGHTS} đêm`);
  }
  if (checkIn > addDays(today, MAXIMUM_DAYS_IN_ADVANCE)) {
    throw businessError("CHECK_IN_TOO_FAR", `Chỉ nhận đặt phòng trước tối đa ${MAXIMUM_DAYS_IN_ADVANCE} ngày`);
  }
  return numberOfNights;
}

export function calculateMockPrice(nightlyRate: number, numberOfNights: number, numberOfRooms: number): PriceBreakdown {
  const subtotalAmount = Math.round(nightlyRate * numberOfNights * numberOfRooms);
  const serviceChargeAmount = Math.round(subtotalAmount * SERVICE_CHARGE_RATE);
  const valueAddedTaxAmount = Math.round((subtotalAmount + serviceChargeAmount) * VALUE_ADDED_TAX_RATE);
  return {
    nightlyRate,
    numberOfNights,
    numberOfRooms,
    subtotalAmount,
    serviceChargeAmount,
    valueAddedTaxAmount,
    totalAmount: subtotalAmount + serviceChargeAmount + valueAddedTaxAmount,
    currency: "VND",
  };
}

function findRoomType(roomTypeId: number): { hotelDetail: HotelDetail; roomType: RoomType } {
  for (const hotelDetail of MOCK_HOTEL_DETAILS) {
    const roomType = hotelDetail.roomTypes.find((candidate) => candidate.id === roomTypeId);
    if (roomType) {
      return { hotelDetail, roomType };
    }
  }
  throw businessError("RESOURCE_NOT_FOUND", `Không tìm thấy loại phòng với id = '${roomTypeId}'`, 404);
}

/** Hai khoảng nửa mở [a, b) và [c, d) chồng lấn khi a < d và b > c. */
function countBookedRooms(roomTypeId: number, checkInDate: string, checkOutDate: string): number {
  let bookedRoomCount = 0;
  for (const booking of store.bookingsByCode.values()) {
    const overlaps = booking.checkInDate < checkOutDate && booking.checkOutDate > checkInDate;
    if (booking.roomTypeId === roomTypeId && holdsRooms(booking) && overlaps) {
      bookedRoomCount += booking.numberOfRooms;
    }
  }
  return bookedRoomCount;
}

function countAvailableRooms(roomTypeId: number, checkInDate: string, checkOutDate: string): number {
  return Math.max(0, PHYSICAL_ROOMS_PER_ROOM_TYPE - countBookedRooms(roomTypeId, checkInDate, checkOutDate));
}

export async function getMockHotelAvailability(
  hotelId: number,
  query: { checkInDate: string; checkOutDate: string; adults: number; children: number },
): Promise<HotelAvailability> {
  const numberOfNights = validateStayPeriod(query.checkInDate, query.checkOutDate);
  const hotelDetail = MOCK_HOTEL_DETAILS.find((candidate) => candidate.summary.id === hotelId);
  if (!hotelDetail) {
    throw businessError("RESOURCE_NOT_FOUND", `Không tìm thấy khách sạn với id = '${hotelId}'`, 404);
  }
  const totalGuests = query.adults + query.children;

  const roomTypes: RoomTypeAvailability[] = hotelDetail.roomTypes.map((roomType) => {
    const maxOccupancy = Math.max(roomType.maxAdults + roomType.maxChildren, 1);
    return {
      roomTypeId: roomType.id,
      name: roomType.name,
      description: roomType.description,
      bedType: roomType.bedType,
      bedCount: roomType.bedCount,
      areaSquareMeters: roomType.areaSquareMeters,
      maxAdults: roomType.maxAdults,
      maxChildren: roomType.maxChildren,
      imageUrls: roomType.imageUrls,
      availableRooms: countAvailableRooms(roomType.id, query.checkInDate, query.checkOutDate),
      totalRooms: PHYSICAL_ROOMS_PER_ROOM_TYPE,
      minimumRoomsForGuests: Math.max(1, Math.ceil(totalGuests / maxOccupancy)),
      pricePerRoom: calculateMockPrice(roomType.basePrice, numberOfNights, 1),
    };
  });

  return { hotelId, ...query, numberOfNights, roomTypes };
}

export async function getMockPriceQuote(query: {
  roomTypeId: number;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
}): Promise<PriceQuote> {
  if (query.numberOfRooms < 1 || query.numberOfRooms > 5) {
    throw businessError("INVALID_ROOM_COUNT", "Số phòng phải từ 1 đến 5");
  }
  const numberOfNights = validateStayPeriod(query.checkInDate, query.checkOutDate);
  const { hotelDetail, roomType } = findRoomType(query.roomTypeId);
  return {
    hotelId: hotelDetail.summary.id,
    roomTypeId: roomType.id,
    roomTypeName: roomType.name,
    checkInDate: query.checkInDate,
    checkOutDate: query.checkOutDate,
    availableRooms: countAvailableRooms(roomType.id, query.checkInDate, query.checkOutDate),
    price: calculateMockPrice(roomType.basePrice, numberOfNights, query.numberOfRooms),
  };
}

function generateBookingCode(): string {
  let bookingCode: string;
  do {
    const randomValues = crypto.getRandomValues(new Uint32Array(8));
    bookingCode = "SV-" + Array.from(randomValues, (value) => BOOKING_CODE_ALPHABET[value % BOOKING_CODE_ALPHABET.length]).join("");
  } while (store.bookingsByCode.has(bookingCode));
  return bookingCode;
}

export async function createMockBooking(request: CreateBookingRequest): Promise<Booking> {
  const numberOfNights = validateStayPeriod(request.checkInDate, request.checkOutDate);

  const existingBookingCode = store.bookingCodesByIdempotencyKey.get(request.idempotencyKey);
  if (existingBookingCode) {
    return store.bookingsByCode.get(existingBookingCode)!;
  }

  const { hotelDetail, roomType } = findRoomType(request.roomTypeId);
  if (request.adults < request.numberOfRooms) {
    throw businessError("ADULT_REQUIRED_PER_ROOM", "Mỗi phòng cần có ít nhất một người lớn");
  }
  if (request.adults > roomType.maxAdults * request.numberOfRooms) {
    throw businessError(
      "TOO_MANY_ADULTS",
      `${request.numberOfRooms} phòng ${roomType.name} chỉ phù hợp tối đa ${roomType.maxAdults * request.numberOfRooms} người lớn`,
    );
  }
  if (request.adults + request.children > (roomType.maxAdults + roomType.maxChildren) * request.numberOfRooms) {
    throw businessError("TOO_MANY_GUESTS", `Số khách vượt quá sức chứa của ${request.numberOfRooms} phòng đã chọn`);
  }

  const availableRooms = countAvailableRooms(roomType.id, request.checkInDate, request.checkOutDate);
  if (availableRooms < request.numberOfRooms) {
    throw businessError(
      "ROOM_UNAVAILABLE",
      availableRooms === 0
        ? "Loại phòng này đã hết phòng trong khoảng thời gian bạn chọn"
        : `Chỉ còn ${availableRooms} phòng trống, không đủ cho ${request.numberOfRooms} phòng bạn yêu cầu`,
      409,
    );
  }

  if (request.paymentMethod === "CREDIT_CARD" && request.card?.lastFourDigits === DECLINED_TEST_CARD_SUFFIX) {
    throw businessError(
      "PAYMENT_DECLINED",
      "Thẻ của bạn bị ngân hàng từ chối. Vui lòng dùng thẻ khác hoặc phương thức khác.",
      402,
    );
  }

  const hotel = hotelDetail.summary;
  const isPaidImmediately = request.paymentMethod === "CREDIT_CARD" || request.paymentMethod === "E_WALLET";
  const isAwaitingTransfer = request.paymentMethod === "BANK_TRANSFER";
  const booking: Booking = {
    bookingCode: generateBookingCode(),
    status: isAwaitingTransfer ? "PENDING_PAYMENT" : "CONFIRMED",
    holdExpiresAt: isAwaitingTransfer ? new Date(Date.now() + HOLD_DURATION_MILLISECONDS).toISOString() : null,
    paymentMethod: request.paymentMethod,
    paymentStatus: isPaidImmediately ? "PAID" : "UNPAID",
    cardLastFourDigits: request.card?.lastFourDigits ?? null,
    hotel: {
      id: hotel.id,
      name: hotel.name,
      slug: hotel.slug,
      addressLine: hotel.addressLine,
      district: hotel.district,
      city: hotel.city,
      thumbnailUrl: hotel.thumbnailUrl,
      contactPhone: "1900 1234",
      checkInTime: hotelDetail.checkInTime,
      checkOutTime: hotelDetail.checkOutTime,
    },
    roomTypeId: roomType.id,
    roomTypeName: roomType.name,
    checkInDate: request.checkInDate,
    checkOutDate: request.checkOutDate,
    numberOfNights,
    numberOfRooms: request.numberOfRooms,
    adults: request.adults,
    children: request.children,
    guestFullName: request.guest.fullName.trim(),
    guestEmail: request.guest.email.trim().toLowerCase(),
    guestPhoneNumber: request.guest.phoneNumber.trim(),
    specialRequests: request.specialRequests?.trim() || null,
    estimatedArrivalTime: request.estimatedArrivalTime || null,
    price: calculateMockPrice(roomType.basePrice, numberOfNights, request.numberOfRooms),
    createdAt: new Date().toISOString(),
    cancelledAt: null,
  };

  store.bookingsByCode.set(booking.bookingCode, booking);
  store.bookingCodesByIdempotencyKey.set(request.idempotencyKey, booking.bookingCode);
  return booking;
}

export async function getMockBooking(bookingCode: string): Promise<Booking | null> {
  const booking = store.bookingsByCode.get(bookingCode.trim().toUpperCase());
  return booking ? expireIfOverdue(booking) : null;
}

