import "server-only";

import { getJson } from "./http-client";
import type { AppRole } from "@/lib/auth/roles";
import type { PageResponse } from "@/types/hotel";

export interface PortfolioMetrics {
  hotels: number; rooms: number; bookings: number; simulatedRevenue: number;
  hotelStatuses: Record<string, number>;
  bookingStatuses: Record<string, number>;
  months: { year: number; month: number; bookings: number; simulatedRevenue: number }[];
  users: number | null; vendors: number | null; staff: number | null;
}

export interface ManagedHotel {
  id: number; slug: string; name: string; description: string | null; propertyType: string; status: string;
  starRating: number; addressLine: string; district: string | null; city: string;
  contactPhone: string | null; contactEmail: string | null; imageUrls: string[]; amenityCodes: string[];
  moderationReason: string | null; ownerName: string;
}
export interface ManagedRoomType {
  id: number; name: string; description: string | null; basePrice: number; maxAdults: number; maxChildren: number;
  bedType: string; bedCount: number; imageUrls: string[]; amenityCodes: string[]; active: boolean;
}
export interface ManagedRoom {
  id: number; roomTypeId: number; roomTypeName: string; roomNumber: string; floorNumber: number | null;
  status: string; notes: string | null;
}
export interface ManagedUser {
  id: number; fullName: string; email: string; role: AppRole; status: string;
  assignedHotelId: number | null; assignedHotelName: string | null; linked: boolean; staffOperationsEnabled: boolean;
}

export const getPortfolio = (area: "vendor" | "admin", accessToken: string) =>
  getJson<PortfolioMetrics>(`/api/v1/${area}/dashboard`, { accessToken });
export const getVendorHotels = (accessToken: string) =>
  getJson<ManagedHotel[]>("/api/v1/vendor/hotels", { accessToken });
export const getManagedHotel = (area: "vendor" | "admin", id: number, accessToken: string) =>
  getJson<ManagedHotel>(`/api/v1/${area}/hotels/${id}`, { accessToken });
export const getVendorInventory = (hotelId: number, accessToken: string) =>
  getJson<{ roomTypes: ManagedRoomType[]; rooms: ManagedRoom[] }>(`/api/v1/vendor/hotels/${hotelId}/inventory`, { accessToken });
export const getVendorStaff = (accessToken: string) =>
  getJson<ManagedUser[]>("/api/v1/vendor/staff", { accessToken });
export const getAdminHotels = (filters: URLSearchParams, accessToken: string) =>
  getJson<PageResponse<ManagedHotel>>(`/api/v1/admin/hotels?${filters}`, { accessToken });
export const getAdminUsers = (filters: URLSearchParams, accessToken: string) =>
  getJson<PageResponse<ManagedUser>>(`/api/v1/admin/users?${filters}`, { accessToken });
export const getAdminUser = (id: number, accessToken: string) =>
  getJson<ManagedUser>(`/api/v1/admin/users/${id}`, { accessToken });
export const getAdminBranches = (accessToken: string) =>
  getJson<{ id: number; name: string }[]>("/api/v1/admin/branches", { accessToken });
