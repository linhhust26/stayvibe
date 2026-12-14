import type {
  HotelSearchParameters,
  HotelSortOption,
  PropertyTypeCode,
} from "@/types/hotel";

export const PRICE_SLIDER_MINIMUM = 0;
export const PRICE_SLIDER_MAXIMUM = 6_000_000;
export const PRICE_SLIDER_STEP = 100_000;
export const DEFAULT_PAGE_SIZE = 10;

const PROPERTY_TYPE_CODES: PropertyTypeCode[] = [
  "HOTEL",
  "RESORT",
  "VILLA",
  "APARTMENT",
  "HOMESTAY",
  "BOUTIQUE",
];

const SORT_OPTIONS: HotelSortOption[] = [
  "RECOMMENDED",
  "PRICE_ASCENDING",
  "PRICE_DESCENDING",
  "RATING_DESCENDING",
  "STAR_RATING_DESCENDING",
];

export type RawSearchParameters = Record<string, string | string[] | undefined>;

function readAll(rawParameters: RawSearchParameters, key: string): string[] {
  const value = rawParameters[key];
  if (value === undefined) {
    return [];
  }
  const values = Array.isArray(value) ? value : [value];
  return values
    .flatMap((item) => item.split(","))
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function readFirst(rawParameters: RawSearchParameters, key: string): string | undefined {
  return readAll(rawParameters, key)[0];
}

function readNumber(rawParameters: RawSearchParameters, key: string): number | undefined {
  const value = readFirst(rawParameters, key);
  if (value === undefined) {
    return undefined;
  }
  const parsedNumber = Number(value);
  return Number.isFinite(parsedNumber) ? parsedNumber : undefined;
}

function isIsoDate(value: string | undefined): value is string {
  return value !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/**
 * Chuyển query string của URL thành tham số tìm kiếm có kiểu, bỏ qua giá trị không hợp lệ.
 */
export function parseSearchParameters(rawParameters: RawSearchParameters): HotelSearchParameters {
  const checkInDate = readFirst(rawParameters, "checkInDate");
  const checkOutDate = readFirst(rawParameters, "checkOutDate");
  const sortBy = readFirst(rawParameters, "sortBy") as HotelSortOption | undefined;

  return {
    destination: readFirst(rawParameters, "destination"),
    checkInDate: isIsoDate(checkInDate) ? checkInDate : undefined,
    checkOutDate: isIsoDate(checkOutDate) ? checkOutDate : undefined,
    adults: readNumber(rawParameters, "adults"),
    children: readNumber(rawParameters, "children"),
    minimumPrice: readNumber(rawParameters, "minimumPrice"),
    maximumPrice: readNumber(rawParameters, "maximumPrice"),
    minimumRating: readNumber(rawParameters, "minimumRating"),
    starRatings: readAll(rawParameters, "starRatings")
      .map(Number)
      .filter((starRating) => Number.isInteger(starRating) && starRating >= 1 && starRating <= 5),
    propertyTypes: readAll(rawParameters, "propertyTypes").filter(
      (propertyType): propertyType is PropertyTypeCode =>
        PROPERTY_TYPE_CODES.includes(propertyType as PropertyTypeCode),
    ),
    amenityCodes: readAll(rawParameters, "amenityCodes"),
    sortBy: sortBy && SORT_OPTIONS.includes(sortBy) ? sortBy : undefined,
    page: readNumber(rawParameters, "page"),
    size: readNumber(rawParameters, "size"),
  };
}

/**
 * Chuyển tham số tìm kiếm thành URLSearchParams; mảng được ghi thành các key lặp lại
 * (amenityCodes=POOL&amenityCodes=SPA) – Spring Boot bind được trực tiếp vào List.
 */
export function buildSearchQueryString(parameters: HotelSearchParameters): string {
  const urlSearchParameters = new URLSearchParams();

  for (const [key, value] of Object.entries(parameters)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        urlSearchParameters.append(key, String(item));
      }
      continue;
    }
    urlSearchParameters.set(key, String(value));
  }

  return urlSearchParameters.toString();
}

export function countActiveFilters(parameters: HotelSearchParameters): number {
  let activeFilterCount = 0;
  if (parameters.minimumPrice !== undefined || parameters.maximumPrice !== undefined) {
    activeFilterCount += 1;
  }
  if (parameters.minimumRating !== undefined) {
    activeFilterCount += 1;
  }
  activeFilterCount += parameters.starRatings?.length ?? 0;
  activeFilterCount += parameters.propertyTypes?.length ?? 0;
  activeFilterCount += parameters.amenityCodes?.length ?? 0;
  return activeFilterCount;
}
