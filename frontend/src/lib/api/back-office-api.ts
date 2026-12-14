import "server-only";

import type { AppRole } from "@/lib/auth/roles";
import type { Booking } from "@/types/booking";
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

export function confirmBankTransfer(bookingCode: string, accessToken: string): Promise<Booking> {
  return postJson<Booking>(`/api/v1/staff/bookings/${encodeURIComponent(bookingCode)}/confirm-payment`, undefined, {
    accessToken,
  });
}
