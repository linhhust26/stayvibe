import "server-only";

import type {
  Amenity,
  HotelDetail,
  HotelSearchParameters,
  HotelSummary,
  PageResponse,
  PropertyTypeSummary,
} from "@/types/hotel";
import { buildSearchQueryString, DEFAULT_PAGE_SIZE } from "@/lib/search-parameters";
import {
  getMockAmenities,
  getMockFeaturedHotels,
  getMockHotelBySlug,
  getMockPropertyTypes,
  searchMockHotels,
} from "@/lib/mock/mock-hotel-api";
import { ApiError, getJson, isMockApiEnabled } from "./http-client";

/**
 * Điểm truy cập duy nhất tới dữ liệu khách sạn. Tự động chuyển sang Mock API
 * khi chưa cấu hình STAYVIBE_API_BASE_URL.
 */

const CATALOG_REVALIDATE_SECONDS = 3600;
const FEATURED_REVALIDATE_SECONDS = 300;

export function searchHotels(parameters: HotelSearchParameters): Promise<PageResponse<HotelSummary>> {
  const parametersWithPageSize = { ...parameters, size: parameters.size ?? DEFAULT_PAGE_SIZE };
  if (isMockApiEnabled()) {
    return searchMockHotels(parametersWithPageSize);
  }
  return getJson<PageResponse<HotelSummary>>(
    `/api/v1/hotels/search?${buildSearchQueryString(parametersWithPageSize)}`,
  );
}

export function getFeaturedHotels(limit = 8): Promise<HotelSummary[]> {
  if (isMockApiEnabled()) {
    return getMockFeaturedHotels(limit);
  }
  return getJson<HotelSummary[]>(`/api/v1/hotels/featured?limit=${limit}`, {
    revalidateSeconds: FEATURED_REVALIDATE_SECONDS,
  });
}

export async function getHotelBySlug(slug: string): Promise<HotelDetail | null> {
  if (isMockApiEnabled()) {
    return getMockHotelBySlug(slug);
  }
  try {
    return await getJson<HotelDetail>(`/api/v1/hotels/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export function getPropertyTypes(): Promise<PropertyTypeSummary[]> {
  if (isMockApiEnabled()) {
    return getMockPropertyTypes();
  }
  return getJson<PropertyTypeSummary[]>("/api/v1/catalog/property-types", {
    revalidateSeconds: CATALOG_REVALIDATE_SECONDS,
  });
}

export function getAmenities(): Promise<Amenity[]> {
  if (isMockApiEnabled()) {
    return getMockAmenities();
  }
  return getJson<Amenity[]>("/api/v1/catalog/amenities", {
    revalidateSeconds: CATALOG_REVALIDATE_SECONDS,
  });
}
