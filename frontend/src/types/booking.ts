import type { BedType } from "./hotel";

export type BookingStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "EXPIRED"
  | "NO_SHOW";
export type PaymentMethod = "PAY_AT_HOTEL" | "CREDIT_CARD" | "BANK_TRANSFER" | "E_WALLET";
export type PaymentStatus = "UNPAID" | "PAID" | "REFUNDED";

export interface PriceBreakdown {
  nightlyRate: number;
  numberOfNights: number;
  numberOfRooms: number;
  subtotalAmount: number;
  serviceChargeAmount: number;
  valueAddedTaxAmount: number;
  totalAmount: number;
  currency: string;
}

export interface RoomTypeAvailability {
  roomTypeId: number;
  name: string;
  description: string | null;
  bedType: BedType;
  bedCount: number;
  areaSquareMeters: number | null;
  maxAdults: number;
  maxChildren: number;
  imageUrls: string[];
  availableRooms: number;
  totalRooms: number;
  minimumRoomsForGuests: number;
  /** Tổng chi phí cả kỳ lưu trú cho MỘT phòng, đã gồm thuế phí. */
  pricePerRoom: PriceBreakdown;
}

export interface HotelAvailability {
  hotelId: number;
  checkInDate: string;
  checkOutDate: string;
  numberOfNights: number;
  adults: number;
  children: number;
  roomTypes: RoomTypeAvailability[];
}

export interface PriceQuote {
  hotelId: number;
  roomTypeId: number;
  roomTypeName: string;
  checkInDate: string;
  checkOutDate: string;
  availableRooms: number;
  price: PriceBreakdown;
}

export interface CreateBookingRequest {
  idempotencyKey: string;
  roomTypeId: number;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adults: number;
  children: number;
  guest: {
    fullName: string;
    email: string;
    phoneNumber: string;
  };
  specialRequests?: string;
  estimatedArrivalTime?: string;
  paymentMethod: PaymentMethod;
  /** Chỉ tên chủ thẻ và 4 số cuối – số thẻ đầy đủ không bao giờ rời khỏi trình duyệt. */
  card?: {
    cardholderName: string;
    lastFourDigits: string;
  };
}

export interface BookedHotel {
  id: number;
  name: string;
  slug: string;
  addressLine: string;
  district: string | null;
  city: string;
  thumbnailUrl: string | null;
  contactPhone: string | null;
  checkInTime: string;
  checkOutTime: string;
}

export interface Booking {
  bookingCode: string;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  cardLastFourDigits: string | null;
  hotel: BookedHotel;
  roomTypeId: number;
  roomTypeName: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfNights: number;
  numberOfRooms: number;
  adults: number;
  children: number;
  guestFullName: string;
  guestEmail: string;
  guestPhoneNumber: string;
  specialRequests: string | null;
  estimatedArrivalTime: string | null;
  price: PriceBreakdown;
  createdAt: string;
  cancelledAt: string | null;
  /** Hạn thanh toán của đơn PENDING_PAYMENT (ISO-8601); quá hạn backend tự hủy giữ chỗ qua RabbitMQ. */
  holdExpiresAt: string | null;
}

export type BookingEventType =
  | "BOOKING_CREATED"
  | "BOOKING_PAYMENT_CONFIRMED"
  | "BOOKING_CANCELLED"
  | "BOOKING_EXPIRED"
  | "BOOKING_CHECKED_IN"
  | "BOOKING_CHECKED_OUT"
  | "BOOKING_NO_SHOW";

/**
 * Payload sự kiện backend đẩy qua WebSocket STOMP (/topic/hotels.{hotelId}.bookings),
 * nguồn từ hotel.notification.queue trên RabbitMQ.
 */
export interface BookingEvent {
  eventId: string;
  type: BookingEventType;
  occurredAt: string;
  bookingId: number;
  bookingCode: string;
  hotelId: number;
  hotelName: string;
  roomTypeId: number;
  roomTypeName: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfNights: number;
  numberOfRooms: number;
  adults: number;
  children: number;
  guestFullName: string;
  guestEmail: string;
  guestPhoneNumber: string;
  specialRequests: string | null;
  totalAmount: number;
  currency: string;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  holdExpiresAt: string | null;
}
