import type {
  Amenity,
  HotelDetail,
  HotelSearchParameters,
  HotelSortOption,
  HotelSummary,
  PageResponse,
  PropertyTypeCode,
  PropertyTypeSummary,
} from "@/types/hotel";
import { DEFAULT_PAGE_SIZE } from "@/lib/search-parameters";
import { MOCK_AMENITIES, MOCK_HOTEL_DETAILS, PROPERTY_TYPE_DISPLAY_NAMES } from "./mock-data";

/**
 * Cài đặt giả lập cùng ngữ nghĩa với HotelSpecifications ở backend để giao diện
 * hoạt động độc lập khi chưa chạy Spring Boot.
 */

const SIMULATED_LATENCY_MILLISECONDS = 250;

function simulateLatency<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), SIMULATED_LATENCY_MILLISECONDS));
}

function normalizeForSearch(text: string): string {
  return text.toLocaleLowerCase("vi").trim();
}

function canAccommodateGuests(hotelDetail: HotelDetail, totalGuests: number): boolean {
  return hotelDetail.roomTypes.some((roomType) => roomType.maxAdults + roomType.maxChildren >= totalGuests);
}

function matchesFilters(hotelDetail: HotelDetail, parameters: HotelSearchParameters): boolean {
  const hotel = hotelDetail.summary;

  if (parameters.destination) {
    const keyword = normalizeForSearch(parameters.destination);
    const searchableFields = [hotel.name, hotel.city, hotel.district ?? ""].map(normalizeForSearch);
    if (!searchableFields.some((field) => field.includes(keyword))) {
      return false;
    }
  }

  const lowestPrice = hotel.lowestNightlyPrice ?? 0;
  if (parameters.minimumPrice !== undefined && lowestPrice < parameters.minimumPrice) {
    return false;
  }
  if (parameters.maximumPrice !== undefined && lowestPrice > parameters.maximumPrice) {
    return false;
  }
  if (parameters.minimumRating !== undefined && hotel.averageRating < parameters.minimumRating) {
    return false;
  }
  if (parameters.starRatings?.length && !parameters.starRatings.includes(hotel.starRating)) {
    return false;
  }
  if (parameters.propertyTypes?.length && !parameters.propertyTypes.includes(hotel.propertyType)) {
    return false;
  }
  if (parameters.amenityCodes?.length) {
    const hotelAmenityCodes = new Set(hotel.amenities.map((amenity) => amenity.code));
    if (!parameters.amenityCodes.every((amenityCode) => hotelAmenityCodes.has(amenityCode))) {
      return false;
    }
  }

  const totalGuests = (parameters.adults ?? 1) + (parameters.children ?? 0);
  return totalGuests <= 1 || canAccommodateGuests(hotelDetail, totalGuests);
}

const SORT_COMPARATORS: Record<HotelSortOption, (first: HotelSummary, second: HotelSummary) => number> = {
  RECOMMENDED: (first, second) =>
    Number(second.featured) - Number(first.featured) ||
    second.averageRating - first.averageRating ||
    second.reviewCount - first.reviewCount,
  PRICE_ASCENDING: (first, second) => (first.lowestNightlyPrice ?? Infinity) - (second.lowestNightlyPrice ?? Infinity),
  PRICE_DESCENDING: (first, second) => (second.lowestNightlyPrice ?? -Infinity) - (first.lowestNightlyPrice ?? -Infinity),
  RATING_DESCENDING: (first, second) =>
    second.averageRating - first.averageRating || second.reviewCount - first.reviewCount,
  STAR_RATING_DESCENDING: (first, second) =>
    second.starRating - first.starRating || second.averageRating - first.averageRating,
};

export function searchMockHotels(parameters: HotelSearchParameters): Promise<PageResponse<HotelSummary>> {
  const page = parameters.page ?? 0;
  const size = parameters.size ?? DEFAULT_PAGE_SIZE;
  const comparator = SORT_COMPARATORS[parameters.sortBy ?? "RECOMMENDED"];

  const matchingHotels = MOCK_HOTEL_DETAILS
    .filter((hotelDetail) => matchesFilters(hotelDetail, parameters))
    .map((hotelDetail) => hotelDetail.summary)
    .sort((first, second) => comparator(first, second) || first.id - second.id);

  const totalPages = Math.ceil(matchingHotels.length / size);
  return simulateLatency({
    content: matchingHotels.slice(page * size, (page + 1) * size),
    page,
    size,
    totalElements: matchingHotels.length,
    totalPages,
    hasNext: page + 1 < totalPages,
  });
}

export function getMockFeaturedHotels(limit: number): Promise<HotelSummary[]> {
  const featuredHotels = MOCK_HOTEL_DETAILS
    .map((hotelDetail) => hotelDetail.summary)
    .filter((hotel) => hotel.featured)
    .sort((first, second) => second.averageRating - first.averageRating)
    .slice(0, limit);
  return simulateLatency(featuredHotels);
}

export function getMockHotelBySlug(slug: string): Promise<HotelDetail | null> {
  return simulateLatency(MOCK_HOTEL_DETAILS.find((hotelDetail) => hotelDetail.summary.slug === slug) ?? null);
}

export function getMockPropertyTypes(): Promise<PropertyTypeSummary[]> {
  const propertyTypeCodes = Object.keys(PROPERTY_TYPE_DISPLAY_NAMES) as PropertyTypeCode[];
  return simulateLatency(
    propertyTypeCodes.map((propertyTypeCode) => ({
      code: propertyTypeCode,
      displayName: PROPERTY_TYPE_DISPLAY_NAMES[propertyTypeCode],
      hotelCount: MOCK_HOTEL_DETAILS.filter((hotelDetail) => hotelDetail.summary.propertyType === propertyTypeCode).length,
    })),
  );
}

export function getMockAmenities(): Promise<Amenity[]> {
  return simulateLatency(MOCK_AMENITIES);
}
