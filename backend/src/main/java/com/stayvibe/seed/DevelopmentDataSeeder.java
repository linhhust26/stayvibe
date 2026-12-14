package com.stayvibe.seed;

import com.stayvibe.hotel.entity.Amenity;
import com.stayvibe.hotel.entity.AmenityCategory;
import com.stayvibe.hotel.entity.BedType;
import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.HotelStatus;
import com.stayvibe.hotel.entity.PropertyType;
import com.stayvibe.hotel.entity.Room;
import com.stayvibe.hotel.entity.RoomType;
import com.stayvibe.hotel.repository.AmenityRepository;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.review.entity.Review;
import com.stayvibe.review.entity.TravelerType;
import com.stayvibe.review.repository.ReviewRepository;
import com.stayvibe.user.entity.User;
import com.stayvibe.user.entity.UserRole;
import com.stayvibe.user.entity.UserStatus;
import com.stayvibe.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Nạp dữ liệu mẫu khi database còn trống. Tắt bằng biến môi trường SEED_ENABLED=false.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "application.seed.enabled", havingValue = "true")
public class DevelopmentDataSeeder implements ApplicationRunner {

    /**
     * Mật khẩu tạm thời cho tài khoản mẫu. Sẽ được thay bằng BCrypt khi tích hợp Spring Security ở phase sau.
     */
    private static final String PLACEHOLDER_PASSWORD_HASH = "{noop}StayVibe@123";

    private static final String UNSPLASH_BASE_URL = "https://images.unsplash.com/photo-";
    private static final String UNSPLASH_PARAMETERS = "?auto=format&fit=crop&w=1200&q=80";

    private static final List<String> ROOM_IMAGE_IDENTIFIERS = List.of(
            "1582719478250-c89cae4dc85b",
            "1618773928121-c32242e63f39",
            "1590490360182-c33d57733427",
            "1611892440504-42a792e24d32",
            "1505693416388-ac5ce068fe85",
            "1631049307264-da0ec9d70304"
    );

    /**
     * Ảnh ngoại cảnh dùng để bổ sung thư viện ảnh của mỗi khách sạn lên 6 ảnh.
     */
    private static final List<String> EXTERIOR_IMAGE_IDENTIFIERS = List.of(
            "1566073771259-6a8506099945",
            "1542314831-068cd1dbfeeb",
            "1520250497591-112f2f40a3f4",
            "1551882547-ff40c63fe5fa",
            "1571896349842-33c89424de2d",
            "1564501049412-61c2a3083791",
            "1540541338287-41700207dee6"
    );

    private static final int GALLERY_EXTERIOR_IMAGE_COUNT = 3;
    private static final int REVIEWS_PER_HOTEL = 8;

    private final UserRepository userRepository;
    private final AmenityRepository amenityRepository;
    private final HotelRepository hotelRepository;
    private final ReviewRepository reviewRepository;
    private final Clock clock;

    @Override
    @Transactional
    public void run(ApplicationArguments arguments) {
        if (hotelRepository.count() == 0) {
            Map<String, Amenity> amenitiesByCode = seedAmenities();
            List<User> vendors = seedUsers();
            List<Hotel> hotels = seedHotels(vendors, amenitiesByCode);
            hotelRepository.saveAll(hotels);
            assignStaffToFirstHotel(hotels.getFirst());
            log.info("Đã seed {} tiện ích, {} người dùng, {} khách sạn.",
                    amenitiesByCode.size(), userRepository.count(), hotels.size());
        }

        // Tách riêng để database đã seed từ Phase 1 vẫn nhận được dữ liệu đánh giá.
        if (reviewRepository.count() == 0) {
            List<Review> reviews = new ArrayList<>();
            hotelRepository.findAll().forEach(hotel -> reviews.addAll(buildReviews(hotel)));
            reviewRepository.saveAll(reviews);
            log.info("Đã seed {} đánh giá.", reviews.size());
        }
    }

    private Map<String, Amenity> seedAmenities() {
        List<Amenity> amenities = List.of(
                amenity("FREE_WIFI", "Wi-Fi miễn phí", "Wifi", AmenityCategory.GENERAL),
                amenity("PARKING", "Bãi đỗ xe", "SquareParking", AmenityCategory.GENERAL),
                amenity("AIR_CONDITIONING", "Điều hòa", "AirVent", AmenityCategory.ROOM),
                amenity("POOL", "Hồ bơi", "WavesLadder", AmenityCategory.WELLNESS),
                amenity("SPA", "Spa & Massage", "Flower2", AmenityCategory.WELLNESS),
                amenity("FITNESS_CENTER", "Phòng gym", "Dumbbell", AmenityCategory.WELLNESS),
                amenity("RESTAURANT", "Nhà hàng", "UtensilsCrossed", AmenityCategory.FOOD_AND_DRINK),
                amenity("BREAKFAST", "Bữa sáng", "Coffee", AmenityCategory.FOOD_AND_DRINK),
                amenity("BAR", "Quầy bar", "Wine", AmenityCategory.FOOD_AND_DRINK),
                amenity("AIRPORT_SHUTTLE", "Đưa đón sân bay", "PlaneLanding", AmenityCategory.SERVICE),
                amenity("FRONT_DESK_24H", "Lễ tân 24/7", "ConciergeBell", AmenityCategory.SERVICE),
                amenity("PET_FRIENDLY", "Cho phép thú cưng", "PawPrint", AmenityCategory.GENERAL),
                amenity("BEACHFRONT", "Giáp biển", "Umbrella", AmenityCategory.GENERAL),
                amenity("KITCHEN", "Bếp riêng", "CookingPot", AmenityCategory.ROOM),
                amenity("BATHTUB", "Bồn tắm", "Bath", AmenityCategory.BATHROOM)
        );
        return amenityRepository.saveAll(amenities).stream()
                .collect(Collectors.toMap(Amenity::getCode, Function.identity()));
    }

    private List<User> seedUsers() {
        userRepository.save(user("admin@stayvibe.vn", "Quản trị viên StayVibe", UserRole.ADMIN));
        userRepository.save(user("linhquang@stayvibe.vn", "Linh Quang", UserRole.CUSTOMER));
        return userRepository.saveAll(List.of(
                user("vendor.lotus@stayvibe.vn", "Tập đoàn Lotus Hospitality", UserRole.VENDOR),
                user("vendor.ocean@stayvibe.vn", "Ocean Pearl Group", UserRole.VENDOR),
                user("vendor.highland@stayvibe.vn", "Highland Stays", UserRole.VENDOR)
        ));
    }

    private void assignStaffToFirstHotel(Hotel hotel) {
        User staff = user("staff@stayvibe.vn", "Trần Thị Lễ Tân", UserRole.STAFF);
        staff.setAssignedHotel(hotel);
        userRepository.save(staff);
    }

    private List<Hotel> seedHotels(List<User> vendors, Map<String, Amenity> amenitiesByCode) {
        User lotus = vendors.get(0);
        User ocean = vendors.get(1);
        User highland = vendors.get(2);

        List<HotelSeed> hotelSeeds = List.of(
                new HotelSeed(lotus, "Lotus Grand Hà Nội", PropertyType.HOTEL, 5, "36 Lý Thường Kiệt", "Hoàn Kiếm", "Hà Nội",
                        "9.2", 1284, true, "1566073771259-6a8506099945", 2_450_000,
                        List.of("FREE_WIFI", "POOL", "SPA", "FITNESS_CENTER", "RESTAURANT", "BREAKFAST", "BAR", "FRONT_DESK_24H", "AIR_CONDITIONING")),
                new HotelSeed(lotus, "Lotus Boutique Phố Cổ", PropertyType.BOUTIQUE, 4, "12 Hàng Bạc", "Hoàn Kiếm", "Hà Nội",
                        "8.9", 642, true, "1445019980597-93fa8acb246c", 1_350_000,
                        List.of("FREE_WIFI", "BREAKFAST", "BAR", "FRONT_DESK_24H", "AIR_CONDITIONING")),
                new HotelSeed(lotus, "Lotus Riverside Sài Gòn", PropertyType.HOTEL, 5, "2 Tôn Đức Thắng", "Quận 1", "TP. Hồ Chí Minh",
                        "9.0", 2031, true, "1542314831-068cd1dbfeeb", 2_890_000,
                        List.of("FREE_WIFI", "POOL", "SPA", "FITNESS_CENTER", "RESTAURANT", "BAR", "AIRPORT_SHUTTLE", "FRONT_DESK_24H", "AIR_CONDITIONING", "BATHTUB")),
                new HotelSeed(lotus, "Lotus Residence Thảo Điền", PropertyType.APARTMENT, 4, "88 Xuân Thủy", "Thủ Đức", "TP. Hồ Chí Minh",
                        "8.6", 415, false, "1522708323590-d24dbb6b0267", 1_150_000,
                        List.of("FREE_WIFI", "KITCHEN", "PARKING", "PET_FRIENDLY", "FITNESS_CENTER", "AIR_CONDITIONING")),
                new HotelSeed(ocean, "Ocean Pearl Resort Đà Nẵng", PropertyType.RESORT, 5, "Võ Nguyên Giáp", "Ngũ Hành Sơn", "Đà Nẵng",
                        "9.4", 1876, true, "1520250497591-112f2f40a3f4", 3_600_000,
                        List.of("FREE_WIFI", "POOL", "SPA", "BEACHFRONT", "RESTAURANT", "BREAKFAST", "BAR", "AIRPORT_SHUTTLE", "FITNESS_CENTER", "AIR_CONDITIONING", "BATHTUB")),
                new HotelSeed(ocean, "Ocean Pearl City Đà Nẵng", PropertyType.HOTEL, 4, "120 Bạch Đằng", "Hải Châu", "Đà Nẵng",
                        "8.5", 932, false, "1551882547-ff40c63fe5fa", 1_250_000,
                        List.of("FREE_WIFI", "POOL", "RESTAURANT", "BREAKFAST", "FRONT_DESK_24H", "AIR_CONDITIONING", "PARKING")),
                new HotelSeed(ocean, "Ocean Pearl Villas Hội An", PropertyType.VILLA, 5, "An Bàng", "Cẩm An", "Hội An",
                        "9.6", 388, true, "1613490493576-7fde63acd811", 5_200_000,
                        List.of("FREE_WIFI", "POOL", "KITCHEN", "BEACHFRONT", "BREAKFAST", "AIRPORT_SHUTTLE", "PET_FRIENDLY", "AIR_CONDITIONING", "BATHTUB")),
                new HotelSeed(ocean, "Ocean Pearl Nha Trang", PropertyType.RESORT, 5, "Trần Phú", "Lộc Thọ", "Nha Trang",
                        "9.1", 1520, true, "1571896349842-33c89424de2d", 2_750_000,
                        List.of("FREE_WIFI", "POOL", "SPA", "BEACHFRONT", "RESTAURANT", "BAR", "FITNESS_CENTER", "AIR_CONDITIONING")),
                new HotelSeed(ocean, "Ocean Pearl Phú Quốc", PropertyType.RESORT, 5, "Bãi Trường", "Dương Tơ", "Phú Quốc",
                        "9.3", 1104, true, "1540541338287-41700207dee6", 3_950_000,
                        List.of("FREE_WIFI", "POOL", "SPA", "BEACHFRONT", "RESTAURANT", "BREAKFAST", "BAR", "AIRPORT_SHUTTLE", "AIR_CONDITIONING", "BATHTUB")),
                new HotelSeed(ocean, "Sunset Pool Villa Phú Quốc", PropertyType.VILLA, 4, "Ông Lang", "Cửa Dương", "Phú Quốc",
                        "8.8", 276, false, "1584132967334-10e028bd69f7", 4_100_000,
                        List.of("FREE_WIFI", "POOL", "KITCHEN", "PARKING", "PET_FRIENDLY", "AIR_CONDITIONING")),
                new HotelSeed(highland, "Highland Pine Đà Lạt", PropertyType.HOTEL, 4, "5 Trần Hưng Đạo", "Phường 10", "Đà Lạt",
                        "8.7", 821, true, "1564501049412-61c2a3083791", 1_050_000,
                        List.of("FREE_WIFI", "RESTAURANT", "BREAKFAST", "PARKING", "FRONT_DESK_24H")),
                new HotelSeed(highland, "Đồi Thông Homestay", PropertyType.HOMESTAY, 3, "Hẻm 3 Tháng 4", "Phường 3", "Đà Lạt",
                        "9.0", 512, false, "1600596542815-ffad4c1539a9", 550_000,
                        List.of("FREE_WIFI", "BREAKFAST", "KITCHEN", "PARKING", "PET_FRIENDLY")),
                new HotelSeed(highland, "Highland Cloud Sa Pa", PropertyType.RESORT, 4, "Thác Bạc", "Sa Pa", "Lào Cai",
                        "9.1", 690, true, "1596394516093-501ba68a0ba6", 1_800_000,
                        List.of("FREE_WIFI", "SPA", "RESTAURANT", "BREAKFAST", "BAR", "BATHTUB")),
                new HotelSeed(highland, "Mây Homestay Sa Pa", PropertyType.HOMESTAY, 3, "Bản Cát Cát", "Sa Pa", "Lào Cai",
                        "8.4", 233, false, "1578683010236-d716f9a3f461", 450_000,
                        List.of("FREE_WIFI", "BREAKFAST", "PARKING")),
                new HotelSeed(highland, "Bay View Hạ Long", PropertyType.HOTEL, 4, "Hạ Long Road", "Bãi Cháy", "Quảng Ninh",
                        "8.3", 1147, false, "1528127269322-539801943592", 1_400_000,
                        List.of("FREE_WIFI", "POOL", "RESTAURANT", "BREAKFAST", "FITNESS_CENTER", "AIR_CONDITIONING", "PARKING")),
                new HotelSeed(lotus, "The Loft Apartment Hà Nội", PropertyType.APARTMENT, 3, "45 Tây Hồ", "Tây Hồ", "Hà Nội",
                        "8.1", 198, false, "1502672260266-1c1ef2d93688", 750_000,
                        List.of("FREE_WIFI", "KITCHEN", "AIR_CONDITIONING", "PET_FRIENDLY"))
        );

        return hotelSeeds.stream().map(seed -> buildHotel(seed, amenitiesByCode)).toList();
    }

    private Hotel buildHotel(HotelSeed seed, Map<String, Amenity> amenitiesByCode) {
        Hotel hotel = Hotel.builder()
                .owner(seed.owner())
                .name(seed.name())
                .slug(toSlug(seed.name()))
                .description("%s – %s tọa lạc tại %s, %s. Không gian tinh tế, dịch vụ tận tâm và vị trí thuận tiện để khám phá thành phố."
                        .formatted(seed.name(), seed.propertyType().getDisplayName().toLowerCase(Locale.ROOT), seed.district(), seed.city()))
                .propertyType(seed.propertyType())
                .status(HotelStatus.ACTIVE)
                .starRating(seed.starRating())
                .addressLine(seed.addressLine())
                .district(seed.district())
                .city(seed.city())
                .contactPhone("1900 1234")
                .contactEmail("booking@" + toSlug(seed.name()) + ".vn")
                .thumbnailUrl(unsplashUrl(seed.thumbnailIdentifier()))
                .imageUrls(buildGalleryImageUrls(seed))
                .amenities(new HashSet<>(seed.amenityCodes().stream().map(amenitiesByCode::get).toList()))
                .averageRating(new BigDecimal(seed.averageRating()))
                .reviewCount(seed.reviewCount())
                .featured(seed.featured())
                .build();

        BigDecimal basePrice = BigDecimal.valueOf(seed.basePrice());
        hotel.addRoomType(buildRoomType("Phòng Superior", basePrice, 2, 0, BedType.QUEEN, "24", "1", amenitiesByCode));
        hotel.addRoomType(buildRoomType("Phòng Deluxe", basePrice.multiply(new BigDecimal("1.35")), 2, 1, BedType.KING, "32", "2", amenitiesByCode));
        hotel.addRoomType(buildRoomType("Suite Gia đình", basePrice.multiply(new BigDecimal("2.10")), 4, 2, BedType.TWIN, "55", "3", amenitiesByCode));

        for (RoomType roomType : hotel.getRoomTypes()) {
            for (int roomIndex = 1; roomIndex <= 4; roomIndex++) {
                Integer floorNumber = hotel.getRoomTypes().indexOf(roomType) + 1;
                roomType.addRoom(Room.builder()
                        .roomNumber("%d%02d".formatted(floorNumber, roomIndex))
                        .floorNumber(floorNumber)
                        .build());
            }
        }
        return hotel;
    }

    /**
     * Ảnh đại diện + 2 ảnh phòng + 3 ảnh ngoại cảnh khác nhau, chọn xoay vòng theo tên để mỗi khách sạn một bộ.
     */
    private static List<String> buildGalleryImageUrls(HotelSeed seed) {
        int rotation = seed.name().length();
        List<String> galleryImageUrls = new ArrayList<>();
        galleryImageUrls.add(unsplashUrl(seed.thumbnailIdentifier()));
        galleryImageUrls.add(unsplashUrl(ROOM_IMAGE_IDENTIFIERS.get(rotation % ROOM_IMAGE_IDENTIFIERS.size())));
        galleryImageUrls.add(unsplashUrl(ROOM_IMAGE_IDENTIFIERS.get((rotation + 1) % ROOM_IMAGE_IDENTIFIERS.size())));
        EXTERIOR_IMAGE_IDENTIFIERS.stream()
                .filter(identifier -> !identifier.equals(seed.thumbnailIdentifier()))
                .skip(rotation % 3)
                .limit(GALLERY_EXTERIOR_IMAGE_COUNT)
                .map(DevelopmentDataSeeder::unsplashUrl)
                .forEach(galleryImageUrls::add);
        return galleryImageUrls;
    }

    private List<Review> buildReviews(Hotel hotel) {
        List<Review> reviews = new ArrayList<>();
        List<String> roomTypeNames = List.of("Phòng Superior", "Phòng Deluxe", "Suite Gia đình");
        LocalDate today = LocalDate.now(clock);

        for (int reviewIndex = 0; reviewIndex < REVIEWS_PER_HOTEL; reviewIndex++) {
            // Đánh giá có điểm thấp nhất (offset -1.6) nhận nhận xét trung tính; các đánh giá khác nhận nhận xét tích cực.
            ReviewTemplate template = reviewIndex == LOWEST_RATED_REVIEW_INDEX
                    ? NEUTRAL_REVIEW_TEMPLATE
                    : POSITIVE_REVIEW_TEMPLATES.get((reviewIndex + hotel.getId().intValue()) % POSITIVE_REVIEW_TEMPLATES.size());
            BigDecimal overallRating = hotel.getAverageRating()
                    .add(REVIEW_RATING_OFFSETS.get(reviewIndex))
                    .max(BigDecimal.ONE)
                    .min(BigDecimal.TEN)
                    .setScale(1, RoundingMode.HALF_UP);
            int baseCategoryRating = overallRating.setScale(0, RoundingMode.HALF_UP).intValue();

            reviews.add(Review.builder()
                    .hotel(hotel)
                    .authorDisplayName(REVIEW_AUTHORS.get((reviewIndex * 5 + hotel.getId().intValue()) % REVIEW_AUTHORS.size()))
                    .authorCountry(reviewIndex % 4 == 3 ? "Singapore" : "Việt Nam")
                    .travelerType(TravelerType.values()[(reviewIndex + hotel.getId().intValue()) % TravelerType.values().length])
                    .roomTypeName(roomTypeNames.get(reviewIndex % roomTypeNames.size()))
                    .stayedOn(today.minusDays(9L + reviewIndex * 23L + hotel.getId() * 3))
                    .overallRating(overallRating)
                    .cleanlinessRating(clampCategoryRating(baseCategoryRating + (reviewIndex % 2)))
                    .locationRating(clampCategoryRating(baseCategoryRating + 1))
                    .serviceRating(clampCategoryRating(baseCategoryRating - (reviewIndex % 3 == 0 ? 1 : 0)))
                    .valueRating(clampCategoryRating(baseCategoryRating - 1 + (reviewIndex % 2)))
                    .title(template.title())
                    .content(template.content())
                    .build());
        }
        return reviews;
    }

    private static int clampCategoryRating(int rating) {
        return Math.clamp(rating, 1, 10);
    }

    private static final List<BigDecimal> REVIEW_RATING_OFFSETS = List.of(
            new BigDecimal("0.6"), new BigDecimal("-0.2"), new BigDecimal("0.4"), new BigDecimal("-0.8"),
            new BigDecimal("0.8"), new BigDecimal("0.0"), new BigDecimal("-1.6"), new BigDecimal("0.2")
    );

    private static final List<String> REVIEW_AUTHORS = List.of(
            "Minh Anh", "Hoàng Nam", "Thu Trang", "Quốc Bảo", "Lan Chi", "Đức Huy",
            "Ngọc Hân", "Tuấn Kiệt", "Mai Phương", "Gia Linh", "Rachel T.", "Kenji M."
    );

    private static final int LOWEST_RATED_REVIEW_INDEX = 6;

    private static final ReviewTemplate NEUTRAL_REVIEW_TEMPLATE = new ReviewTemplate("Ổn nhưng có thể tốt hơn",
            "Không gian đẹp, nhưng hôm mình ở điều hòa phòng hơi ồn. Báo lễ tân thì được đổi phòng ngay, thái độ phục vụ rất tốt.");

    private static final List<ReviewTemplate> POSITIVE_REVIEW_TEMPLATES = List.of(
            new ReviewTemplate("Kỳ nghỉ tuyệt vời, sẽ quay lại",
                    "Phòng sạch sẽ, thơm tho, view đẹp hơn cả ảnh. Nhân viên lễ tân nhiệt tình, hỗ trợ check-in sớm cho gia đình mình. Bữa sáng đa dạng, nhiều món Việt ngon."),
            new ReviewTemplate("Vị trí thuận tiện",
                    "Đi bộ vài phút là tới các điểm tham quan và quán ăn nổi tiếng. Phòng hơi nhỏ so với mong đợi nhưng bù lại rất yên tĩnh, cách âm tốt."),
            new ReviewTemplate("Dịch vụ chuyên nghiệp",
                    "Mình đi công tác nên cần chỗ ở yên tĩnh có wifi mạnh – khách sạn đáp ứng hoàn hảo. Quầy lễ tân 24/7 xử lý yêu cầu rất nhanh."),
            new ReviewTemplate("Đáng đồng tiền",
                    "Giá hợp lý cho chất lượng nhận được. Hồ bơi rộng, ít người. Điểm trừ nhỏ là thang máy giờ cao điểm phải chờ hơi lâu."),
            new ReviewTemplate("Phù hợp cho gia đình có trẻ nhỏ",
                    "Suite gia đình rộng rãi, có góc chơi cho bé. Nhân viên chuẩn bị sẵn giường phụ và đồ dùng trẻ em mà không cần nhắc."),
            new ReviewTemplate("Trải nghiệm đáng nhớ",
                    "Mọi thứ đều chỉn chu từ lúc đặt phòng tới khi trả phòng. Spa rất thư giãn, nhà hàng có món hải sản tươi ngon.")
    );

    private record ReviewTemplate(String title, String content) {
    }

    private RoomType buildRoomType(
            String name,
            BigDecimal basePrice,
            int maxAdults,
            int maxChildren,
            BedType bedType,
            String areaSquareMeters,
            String imageSeed,
            Map<String, Amenity> amenitiesByCode
    ) {
        return RoomType.builder()
                .name(name)
                .description(name + " rộng rãi, đầy đủ tiện nghi hiện đại.")
                .basePrice(basePrice.setScale(-3, java.math.RoundingMode.HALF_UP).setScale(2))
                .maxAdults(maxAdults)
                .maxChildren(maxChildren)
                .bedType(bedType)
                .bedCount(bedType == BedType.TWIN ? 2 : 1)
                .areaSquareMeters(new BigDecimal(areaSquareMeters))
                .imageUrls(List.of(unsplashUrl(ROOM_IMAGE_IDENTIFIERS.get(Integer.parseInt(imageSeed) % ROOM_IMAGE_IDENTIFIERS.size()))))
                .amenities(new HashSet<>(List.of(amenitiesByCode.get("AIR_CONDITIONING"), amenitiesByCode.get("FREE_WIFI"))))
                .build();
    }

    private Amenity amenity(String code, String name, String iconName, AmenityCategory category) {
        return Amenity.builder().code(code).name(name).iconName(iconName).category(category).build();
    }

    private User user(String email, String fullName, UserRole role) {
        return User.builder()
                .email(email)
                .fullName(fullName)
                .passwordHash(PLACEHOLDER_PASSWORD_HASH)
                .role(role)
                .status(UserStatus.ACTIVE)
                .emailVerified(true)
                .build();
    }

    private static String unsplashUrl(String photoIdentifier) {
        return UNSPLASH_BASE_URL + photoIdentifier + UNSPLASH_PARAMETERS;
    }

    /**
     * Chuyển tên tiếng Việt thành slug URL: "Lotus Grand Hà Nội" → "lotus-grand-ha-noi".
     */
    static String toSlug(String text) {
        String withoutDiacritics = Normalizer.normalize(text, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'D');
        return withoutDiacritics.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
    }

    private record HotelSeed(
            User owner,
            String name,
            PropertyType propertyType,
            int starRating,
            String addressLine,
            String district,
            String city,
            String averageRating,
            int reviewCount,
            boolean featured,
            String thumbnailIdentifier,
            long basePrice,
            List<String> amenityCodes
    ) {
    }
}
