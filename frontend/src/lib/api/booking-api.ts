import "server-only";

import type { PageResponse } from "@/types/hotel";

import type { Booking, BookingStatus, CreateBookingRequest, HotelAvailability, PriceQuote } from "@/types/booking";
import {
  createMockBooking,
  getMockBooking,
  getMockHotelAvailability,
  getMockPriceQuote,
} from "@/lib/mock/mock-booking-api";
import { ApiError, getJson, isMockApiEnabled, postJson } from "./http-client";

export interface AvailabilityQuery {
  checkInDate: string;
  checkOutDate: string;
  adults: number;
  children: number;
}

export function getHotelAvailability(hotelId: number, query: AvailabilityQuery): Promise<HotelAvailability> {
  if (isMockApiEnabled()) {
    return getMockHotelAvailability(hotelId, query);
  }
  const queryString = new URLSearchParams({
    checkInDate: query.checkInDate,
    checkOutDate: query.checkOutDate,
    adults: String(query.adults),
    children: String(query.children),
  });
  return getJson<HotelAvailability>(`/api/v1/hotels/${hotelId}/availability?${queryString}`);
}

export interface PriceQuoteQuery {
  roomTypeId: number;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
}

export function getPriceQuote(query: PriceQuoteQuery): Promise<PriceQuote> {
  if (isMockApiEnabled()) {
    return getMockPriceQuote(query);
  }
  const queryString = new URLSearchParams({
    roomTypeId: String(query.roomTypeId),
    checkInDate: query.checkInDate,
    checkOutDate: query.checkOutDate,
    numberOfRooms: String(query.numberOfRooms),
  });
  return getJson<PriceQuote>(`/api/v1/bookings/quote?${queryString}`);
}

/** Yêu cầu access token Keycloak có role CUSTOMER – backend trả 401/403 nếu thiếu. */
export function createBooking(request: CreateBookingRequest, accessToken: string): Promise<Booking> {
  if (isMockApiEnabled()) {
    return createMockBooking(request);
  }
  return postJson<Booking>("/api/v1/bookings", request, { accessToken });
}

export interface BookingHistoryItem {
  bookingCode: string;
  hotelName: string;
  roomTypeName: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  status: BookingStatus;
}

export function getBookingHistory(query: { status?: BookingStatus; page: number }, accessToken: string) {
  const params = new URLSearchParams({ page: String(query.page) });
  if (query.status) params.set("status", query.status);
  return getJson<PageResponse<BookingHistoryItem>>(`/api/v1/bookings?${params}`, { accessToken });
}

export function cancelBooking(code: string, accessToken: string) {
  return postJson<Booking>(`/api/v1/bookings/${encodeURIComponent(code)}/cancel`, undefined, { accessToken });
}

export async function getBookingReviewEligibility(code: string, accessToken: string) {
  try {
    return await getJson<{ eligible: boolean; submitted: boolean }>(`/api/v1/bookings/${encodeURIComponent(code)}/review`, { accessToken });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) return null;
    throw error;
  }
}

export function submitBookingReview(code: string, form: object, accessToken: string) {
  return postJson(`/api/v1/bookings/${encodeURIComponent(code)}/review`, form, { accessToken });
}

/** Backend chỉ trả đơn cho chủ đơn hoặc nhân sự chi nhánh; người khác nhận 404. */
export async function getBooking(bookingCode: string, accessToken: string): Promise<Booking | null> {
  if (isMockApiEnabled()) {
    return getMockBooking(bookingCode);
  }
  try {
    return await getJson<Booking>(`/api/v1/bookings/${encodeURIComponent(bookingCode)}`, { accessToken });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}
