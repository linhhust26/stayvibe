import type { Amenity, HotelDetail, HotelSummary, PropertyTypeCode, RoomType } from "@/types/hotel";

/**
 * Dữ liệu mẫu khớp với DevelopmentDataSeeder ở backend, dùng khi chưa cấu hình STAYVIBE_API_BASE_URL.
 */

const UNSPLASH_PARAMETERS = "?auto=format&fit=crop&w=1200&q=80";

export function unsplashImageUrl(photoIdentifier: string): string {
  return `https://images.unsplash.com/photo-${photoIdentifier}${UNSPLASH_PARAMETERS}`;
}

const ROOM_IMAGE_IDENTIFIERS = [
  "1582719478250-c89cae4dc85b",
  "1618773928121-c32242e63f39",
  "1590490360182-c33d57733427",
  "1611892440504-42a792e24d32",
  "1505693416388-ac5ce068fe85",
  "1631049307264-da0ec9d70304",
];

const EXTERIOR_IMAGE_IDENTIFIERS = [
  "1566073771259-6a8506099945",
  "1542314831-068cd1dbfeeb",
  "1520250497591-112f2f40a3f4",
  "1551882547-ff40c63fe5fa",
  "1571896349842-33c89424de2d",
  "1564501049412-61c2a3083791",
  "1540541338287-41700207dee6",
];

const GALLERY_EXTERIOR_IMAGE_COUNT = 3;

/**
 * Khớp với DevelopmentDataSeeder.buildGalleryImageUrls: ảnh đại diện + 2 ảnh phòng + 3 ảnh ngoại cảnh.
 */
function buildGalleryImageUrls(seed: { name: string; thumbnailIdentifier: string }): string[] {
  const rotation = seed.name.length;
  const exteriorImageUrls = EXTERIOR_IMAGE_IDENTIFIERS
    .filter((identifier) => identifier !== seed.thumbnailIdentifier)
    .slice(rotation % 3, (rotation % 3) + GALLERY_EXTERIOR_IMAGE_COUNT)
    .map(unsplashImageUrl);
  return [
    unsplashImageUrl(seed.thumbnailIdentifier),
    unsplashImageUrl(ROOM_IMAGE_IDENTIFIERS[rotation % ROOM_IMAGE_IDENTIFIERS.length]),
    unsplashImageUrl(ROOM_IMAGE_IDENTIFIERS[(rotation + 1) % ROOM_IMAGE_IDENTIFIERS.length]),
    ...exteriorImageUrls,
  ];
}

export const PROPERTY_TYPE_DISPLAY_NAMES: Record<PropertyTypeCode, string> = {
  HOTEL: "Khách sạn",
  RESORT: "Khu nghỉ dưỡng",
  VILLA: "Biệt thự",
  APARTMENT: "Căn hộ",
  HOMESTAY: "Homestay",
  BOUTIQUE: "Boutique",
};

export const MOCK_AMENITIES: Amenity[] = [
  { code: "FREE_WIFI", name: "Wi-Fi miễn phí", iconName: "Wifi", category: "GENERAL" },
  { code: "PARKING", name: "Bãi đỗ xe", iconName: "SquareParking", category: "GENERAL" },
  { code: "PET_FRIENDLY", name: "Cho phép thú cưng", iconName: "PawPrint", category: "GENERAL" },
  { code: "BEACHFRONT", name: "Giáp biển", iconName: "Umbrella", category: "GENERAL" },
  { code: "AIR_CONDITIONING", name: "Điều hòa", iconName: "AirVent", category: "ROOM" },
  { code: "KITCHEN", name: "Bếp riêng", iconName: "CookingPot", category: "ROOM" },
  { code: "BATHTUB", name: "Bồn tắm", iconName: "Bath", category: "BATHROOM" },
  { code: "RESTAURANT", name: "Nhà hàng", iconName: "UtensilsCrossed", category: "FOOD_AND_DRINK" },
  { code: "BREAKFAST", name: "Bữa sáng", iconName: "Coffee", category: "FOOD_AND_DRINK" },
  { code: "BAR", name: "Quầy bar", iconName: "Wine", category: "FOOD_AND_DRINK" },
  { code: "POOL", name: "Hồ bơi", iconName: "WavesLadder", category: "WELLNESS" },
  { code: "SPA", name: "Spa & Massage", iconName: "Flower2", category: "WELLNESS" },
  { code: "FITNESS_CENTER", name: "Phòng gym", iconName: "Dumbbell", category: "WELLNESS" },
  { code: "AIRPORT_SHUTTLE", name: "Đưa đón sân bay", iconName: "PlaneLanding", category: "SERVICE" },
  { code: "FRONT_DESK_24H", name: "Lễ tân 24/7", iconName: "ConciergeBell", category: "SERVICE" },
];

interface HotelSeed {
  name: string;
  propertyType: PropertyTypeCode;
  starRating: number;
  addressLine: string;
  district: string;
  city: string;
  averageRating: number;
  reviewCount: number;
  featured: boolean;
  thumbnailIdentifier: string;
  basePrice: number;
  amenityCodes: string[];
}

const HOTEL_SEEDS: HotelSeed[] = [
  { name: "Lotus Grand Hà Nội", propertyType: "HOTEL", starRating: 5, addressLine: "36 Lý Thường Kiệt", district: "Hoàn Kiếm", city: "Hà Nội", averageRating: 9.2, reviewCount: 1284, featured: true, thumbnailIdentifier: "1566073771259-6a8506099945", basePrice: 2_450_000, amenityCodes: ["FREE_WIFI", "POOL", "SPA", "FITNESS_CENTER", "RESTAURANT", "BREAKFAST", "BAR", "FRONT_DESK_24H", "AIR_CONDITIONING"] },
  { name: "Lotus Boutique Phố Cổ", propertyType: "BOUTIQUE", starRating: 4, addressLine: "12 Hàng Bạc", district: "Hoàn Kiếm", city: "Hà Nội", averageRating: 8.9, reviewCount: 642, featured: true, thumbnailIdentifier: "1445019980597-93fa8acb246c", basePrice: 1_350_000, amenityCodes: ["FREE_WIFI", "BREAKFAST", "BAR", "FRONT_DESK_24H", "AIR_CONDITIONING"] },
  { name: "Lotus Riverside Sài Gòn", propertyType: "HOTEL", starRating: 5, addressLine: "2 Tôn Đức Thắng", district: "Quận 1", city: "TP. Hồ Chí Minh", averageRating: 9.0, reviewCount: 2031, featured: true, thumbnailIdentifier: "1542314831-068cd1dbfeeb", basePrice: 2_890_000, amenityCodes: ["FREE_WIFI", "POOL", "SPA", "FITNESS_CENTER", "RESTAURANT", "BAR", "AIRPORT_SHUTTLE", "FRONT_DESK_24H", "AIR_CONDITIONING", "BATHTUB"] },
  { name: "Lotus Residence Thảo Điền", propertyType: "APARTMENT", starRating: 4, addressLine: "88 Xuân Thủy", district: "Thủ Đức", city: "TP. Hồ Chí Minh", averageRating: 8.6, reviewCount: 415, featured: false, thumbnailIdentifier: "1522708323590-d24dbb6b0267", basePrice: 1_150_000, amenityCodes: ["FREE_WIFI", "KITCHEN", "PARKING", "PET_FRIENDLY", "FITNESS_CENTER", "AIR_CONDITIONING"] },
  { name: "Ocean Pearl Resort Đà Nẵng", propertyType: "RESORT", starRating: 5, addressLine: "Võ Nguyên Giáp", district: "Ngũ Hành Sơn", city: "Đà Nẵng", averageRating: 9.4, reviewCount: 1876, featured: true, thumbnailIdentifier: "1520250497591-112f2f40a3f4", basePrice: 3_600_000, amenityCodes: ["FREE_WIFI", "POOL", "SPA", "BEACHFRONT", "RESTAURANT", "BREAKFAST", "BAR", "AIRPORT_SHUTTLE", "FITNESS_CENTER", "AIR_CONDITIONING", "BATHTUB"] },
  { name: "Ocean Pearl City Đà Nẵng", propertyType: "HOTEL", starRating: 4, addressLine: "120 Bạch Đằng", district: "Hải Châu", city: "Đà Nẵng", averageRating: 8.5, reviewCount: 932, featured: false, thumbnailIdentifier: "1551882547-ff40c63fe5fa", basePrice: 1_250_000, amenityCodes: ["FREE_WIFI", "POOL", "RESTAURANT", "BREAKFAST", "FRONT_DESK_24H", "AIR_CONDITIONING", "PARKING"] },
  { name: "Ocean Pearl Villas Hội An", propertyType: "VILLA", starRating: 5, addressLine: "An Bàng", district: "Cẩm An", city: "Hội An", averageRating: 9.6, reviewCount: 388, featured: true, thumbnailIdentifier: "1613490493576-7fde63acd811", basePrice: 5_200_000, amenityCodes: ["FREE_WIFI", "POOL", "KITCHEN", "BEACHFRONT", "BREAKFAST", "AIRPORT_SHUTTLE", "PET_FRIENDLY", "AIR_CONDITIONING", "BATHTUB"] },
  { name: "Ocean Pearl Nha Trang", propertyType: "RESORT", starRating: 5, addressLine: "Trần Phú", district: "Lộc Thọ", city: "Nha Trang", averageRating: 9.1, reviewCount: 1520, featured: true, thumbnailIdentifier: "1571896349842-33c89424de2d", basePrice: 2_750_000, amenityCodes: ["FREE_WIFI", "POOL", "SPA", "BEACHFRONT", "RESTAURANT", "BAR", "FITNESS_CENTER", "AIR_CONDITIONING"] },
  { name: "Ocean Pearl Phú Quốc", propertyType: "RESORT", starRating: 5, addressLine: "Bãi Trường", district: "Dương Tơ", city: "Phú Quốc", averageRating: 9.3, reviewCount: 1104, featured: true, thumbnailIdentifier: "1540541338287-41700207dee6", basePrice: 3_950_000, amenityCodes: ["FREE_WIFI", "POOL", "SPA", "BEACHFRONT", "RESTAURANT", "BREAKFAST", "BAR", "AIRPORT_SHUTTLE", "AIR_CONDITIONING", "BATHTUB"] },
  { name: "Sunset Pool Villa Phú Quốc", propertyType: "VILLA", starRating: 4, addressLine: "Ông Lang", district: "Cửa Dương", city: "Phú Quốc", averageRating: 8.8, reviewCount: 276, featured: false, thumbnailIdentifier: "1584132967334-10e028bd69f7", basePrice: 4_100_000, amenityCodes: ["FREE_WIFI", "POOL", "KITCHEN", "PARKING", "PET_FRIENDLY", "AIR_CONDITIONING"] },
  { name: "Highland Pine Đà Lạt", propertyType: "HOTEL", starRating: 4, addressLine: "5 Trần Hưng Đạo", district: "Phường 10", city: "Đà Lạt", averageRating: 8.7, reviewCount: 821, featured: true, thumbnailIdentifier: "1564501049412-61c2a3083791", basePrice: 1_050_000, amenityCodes: ["FREE_WIFI", "RESTAURANT", "BREAKFAST", "PARKING", "FRONT_DESK_24H"] },
  { name: "Đồi Thông Homestay", propertyType: "HOMESTAY", starRating: 3, addressLine: "Hẻm 3 Tháng 4", district: "Phường 3", city: "Đà Lạt", averageRating: 9.0, reviewCount: 512, featured: false, thumbnailIdentifier: "1600596542815-ffad4c1539a9", basePrice: 550_000, amenityCodes: ["FREE_WIFI", "BREAKFAST", "KITCHEN", "PARKING", "PET_FRIENDLY"] },
  { name: "Highland Cloud Sa Pa", propertyType: "RESORT", starRating: 4, addressLine: "Thác Bạc", district: "Sa Pa", city: "Lào Cai", averageRating: 9.1, reviewCount: 690, featured: true, thumbnailIdentifier: "1596394516093-501ba68a0ba6", basePrice: 1_800_000, amenityCodes: ["FREE_WIFI", "SPA", "RESTAURANT", "BREAKFAST", "BAR", "BATHTUB"] },
  { name: "Mây Homestay Sa Pa", propertyType: "HOMESTAY", starRating: 3, addressLine: "Bản Cát Cát", district: "Sa Pa", city: "Lào Cai", averageRating: 8.4, reviewCount: 233, featured: false, thumbnailIdentifier: "1578683010236-d716f9a3f461", basePrice: 450_000, amenityCodes: ["FREE_WIFI", "BREAKFAST", "PARKING"] },
  { name: "Bay View Hạ Long", propertyType: "HOTEL", starRating: 4, addressLine: "Hạ Long Road", district: "Bãi Cháy", city: "Quảng Ninh", averageRating: 8.3, reviewCount: 1147, featured: false, thumbnailIdentifier: "1528127269322-539801943592", basePrice: 1_400_000, amenityCodes: ["FREE_WIFI", "POOL", "RESTAURANT", "BREAKFAST", "FITNESS_CENTER", "AIR_CONDITIONING", "PARKING"] },
  { name: "The Loft Apartment Hà Nội", propertyType: "APARTMENT", starRating: 3, addressLine: "45 Tây Hồ", district: "Tây Hồ", city: "Hà Nội", averageRating: 8.1, reviewCount: 198, featured: false, thumbnailIdentifier: "1502672260266-1c1ef2d93688", basePrice: 750_000, amenityCodes: ["FREE_WIFI", "KITCHEN", "AIR_CONDITIONING", "PET_FRIENDLY"] },
];

export function toSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function roundToThousand(amount: number): number {
  return Math.round(amount / 1000) * 1000;
}

function buildRoomTypes(hotelIdentifier: number, basePrice: number): RoomType[] {
  return [
    { id: hotelIdentifier * 10 + 1, name: "Phòng Superior", description: "Phòng Superior rộng rãi, đầy đủ tiện nghi hiện đại.", basePrice, maxAdults: 2, maxChildren: 0, bedType: "QUEEN", bedCount: 1, areaSquareMeters: 24, imageUrls: [unsplashImageUrl(ROOM_IMAGE_IDENTIFIERS[1])] },
    { id: hotelIdentifier * 10 + 2, name: "Phòng Deluxe", description: "Phòng Deluxe rộng rãi, đầy đủ tiện nghi hiện đại.", basePrice: roundToThousand(basePrice * 1.35), maxAdults: 2, maxChildren: 1, bedType: "KING", bedCount: 1, areaSquareMeters: 32, imageUrls: [unsplashImageUrl(ROOM_IMAGE_IDENTIFIERS[2])] },
    { id: hotelIdentifier * 10 + 3, name: "Suite Gia đình", description: "Suite Gia đình rộng rãi, đầy đủ tiện nghi hiện đại.", basePrice: roundToThousand(basePrice * 2.1), maxAdults: 4, maxChildren: 2, bedType: "TWIN", bedCount: 2, areaSquareMeters: 55, imageUrls: [unsplashImageUrl(ROOM_IMAGE_IDENTIFIERS[3])] },
  ];
}

const amenitiesByCode = new Map(MOCK_AMENITIES.map((amenity) => [amenity.code, amenity]));

export const MOCK_HOTEL_DETAILS: HotelDetail[] = HOTEL_SEEDS.map((seed, index) => {
  const hotelIdentifier = index + 1;
  const thumbnailUrl = unsplashImageUrl(seed.thumbnailIdentifier);
  const summary: HotelSummary = {
    id: hotelIdentifier,
    name: seed.name,
    slug: toSlug(seed.name),
    propertyType: seed.propertyType,
    propertyTypeDisplayName: PROPERTY_TYPE_DISPLAY_NAMES[seed.propertyType],
    starRating: seed.starRating,
    addressLine: seed.addressLine,
    district: seed.district,
    city: seed.city,
    thumbnailUrl,
    imageUrls: buildGalleryImageUrls(seed),
    averageRating: seed.averageRating,
    reviewCount: seed.reviewCount,
    lowestNightlyPrice: seed.basePrice,
    featured: seed.featured,
    amenities: seed.amenityCodes
      .map((amenityCode) => amenitiesByCode.get(amenityCode))
      .filter((amenity): amenity is Amenity => amenity !== undefined)
      .sort((first, second) => first.name.localeCompare(second.name, "vi")),
  };

  return {
    summary,
    description: `${seed.name} – ${PROPERTY_TYPE_DISPLAY_NAMES[seed.propertyType].toLowerCase()} tọa lạc tại ${seed.district}, ${seed.city}. Không gian tinh tế, dịch vụ tận tâm và vị trí thuận tiện để khám phá thành phố.`,
    checkInTime: "14:00:00",
    checkOutTime: "12:00:00",
    roomTypes: buildRoomTypes(hotelIdentifier, seed.basePrice),
  };
});
