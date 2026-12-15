import "server-only";

import type { AppRole } from "@/lib/auth/roles";
import type { Booking, BookingStatus } from "@/types/booking";
import type { PageResponse } from "@/types/hotel";
import { getJson, postJson } from "./http-client";

export interface OperableHotel {
  id: number;
  name: string;
  slug: string;
  city: string;
}

export interface CurrentUser {
  id: number;
  keycloakId: string;
  email: string;
  fullName: string;
  roles: AppRole[];
  /** STAFF: chi nhánh được phân công; VENDOR: khách sạn sở hữu; ADMIN: tất cả. */
  operableHotels: OperableHotel[];
}

export function getCurrentUser(accessToken: string): Promise<CurrentUser> {
  return getJson<CurrentUser>("/api/v1/me", { accessToken });
}

export function getRecentHotelBookings(hotelId: number, accessToken: string): Promise<Booking[]> {
  return getJson<Booking[]>(`/api/v1/staff/hotels/${hotelId}/bookings`, { accessToken });
}

export interface BookingMetrics {
  total: number;
  pendingPayment: number;
  confirmed: number;
  checkedIn: number;
  arrivalsToday: number;
  departuresToday: number;
}

export function getBookingMetrics(hotelId: number, accessToken: string) {
  return getJson<BookingMetrics>(`/api/v1/staff/hotels/${hotelId}/booking-metrics`, { accessToken });
}

export function searchOperationsBookings(endpoint: string, filters: { q?: string; status?: BookingStatus; page: number; hotelId?: number }, accessToken: string) {
  const params = new URLSearchParams({ page: String(Number.isSafeInteger(filters.page) ? Math.min(100000, Math.max(0, filters.page)) : 0) });
  if (filters.hotelId) params.set("hotelId", String(filters.hotelId));
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  return getJson<PageResponse<Booking>>(`${endpoint}?${params}`, { accessToken });
}

export function changeStayStatus(code: string, status: "CHECKED_IN" | "CHECKED_OUT" | "NO_SHOW", accessToken: string) {
  return postJson<Booking>(`/api/v1/staff/bookings/${encodeURIComponent(code)}/stay-status?status=${status}`, undefined, { accessToken });
}

export function confirmBankTransfer(bookingCode: string, accessToken: string): Promise<Booking> {
  return postJson<Booking>(`/api/v1/staff/bookings/${encodeURIComponent(bookingCode)}/confirm-payment`, undefined, {
    accessToken,
  });
}
