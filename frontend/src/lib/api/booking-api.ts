import "server-only";

import type { Booking, CreateBookingRequest, HotelAvailability, PriceQuote } from "@/types/booking";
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
