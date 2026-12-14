export type PropertyTypeCode =
  | "HOTEL"
  | "RESORT"
  | "VILLA"
  | "APARTMENT"
  | "HOMESTAY"
  | "BOUTIQUE";

export type AmenityCategory =
  | "GENERAL"
  | "ROOM"
  | "BATHROOM"
  | "FOOD_AND_DRINK"
  | "WELLNESS"
  | "SERVICE";

export type BedType = "SINGLE" | "DOUBLE" | "QUEEN" | "KING" | "TWIN" | "BUNK";

export type HotelSortOption =
  | "RECOMMENDED"
  | "PRICE_ASCENDING"
  | "PRICE_DESCENDING"
  | "RATING_DESCENDING"
  | "STAR_RATING_DESCENDING";

export interface Amenity {
  code: string;
  name: string;
  iconName: string;
  category: AmenityCategory;
}

export interface PropertyTypeSummary {
  code: PropertyTypeCode;
  displayName: string;
  hotelCount: number;
}

export interface HotelSummary {
  id: number;
  name: string;
  slug: string;
  propertyType: PropertyTypeCode;
  propertyTypeDisplayName: string;
  starRating: number;
  addressLine: string;
  district: string | null;
  city: string;
  thumbnailUrl: string | null;
  imageUrls: string[];
  averageRating: number;
  reviewCount: number;
  lowestNightlyPrice: number | null;
  featured: boolean;
  amenities: Amenity[];
}

export interface RoomType {
  id: number;
  name: string;
  description: string | null;
  basePrice: number;
  maxAdults: number;
  maxChildren: number;
  bedType: BedType;
  bedCount: number;
  areaSquareMeters: number | null;
  imageUrls: string[];
}

export interface HotelDetail {
  summary: HotelSummary;
  description: string | null;
  checkInTime: string;
  checkOutTime: string;
  roomTypes: RoomType[];
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

/**
 * Tham số tìm kiếm khớp 1-1 với HotelSearchRequest ở backend.
 */
export interface HotelSearchParameters {
  destination?: string;
  checkInDate?: string;
  checkOutDate?: string;
  adults?: number;
  children?: number;
  minimumPrice?: number;
  maximumPrice?: number;
  minimumRating?: number;
  starRatings?: number[];
  propertyTypes?: PropertyTypeCode[];
  amenityCodes?: string[];
  sortBy?: HotelSortOption;
  page?: number;
  size?: number;
}
