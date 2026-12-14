import "server-only";

import { format, subDays } from "date-fns";
import type { PageResponse } from "@/types/hotel";
import type { Review, ReviewRatingBucket, ReviewSummary, TravelerType } from "@/types/review";
import { MOCK_HOTEL_DETAILS } from "./mock-data";

/**
 * Sinh đánh giá mẫu theo cùng thuật toán với DevelopmentDataSeeder.buildReviews.
 */

const REVIEWS_PER_HOTEL = 8;
const RATING_OFFSETS = [0.6, -0.2, 0.4, -0.8, 0.8, 0, -1.6, 0.2];
const ROOM_TYPE_NAMES = ["Phòng Superior", "Phòng Deluxe", "Suite Gia đình"];
const TRAVELER_TYPES: { code: TravelerType; displayName: string }[] = [
  { code: "SOLO", displayName: "Du lịch một mình" },
  { code: "COUPLE", displayName: "Cặp đôi" },
  { code: "FAMILY", displayName: "Gia đình" },
  { code: "FRIENDS", displayName: "Nhóm bạn" },
  { code: "BUSINESS", displayName: "Công tác" },
];
const AUTHORS = [
  "Minh Anh", "Hoàng Nam", "Thu Trang", "Quốc Bảo", "Lan Chi", "Đức Huy",
  "Ngọc Hân", "Tuấn Kiệt", "Mai Phương", "Gia Linh", "Rachel T.", "Kenji M.",
];
const LOWEST_RATED_REVIEW_INDEX = 6;
const NEUTRAL_TEMPLATE = {
  title: "Ổn nhưng có thể tốt hơn",
  content: "Không gian đẹp, nhưng hôm mình ở điều hòa phòng hơi ồn. Báo lễ tân thì được đổi phòng ngay, thái độ phục vụ rất tốt.",
};
const POSITIVE_TEMPLATES = [
  { title: "Kỳ nghỉ tuyệt vời, sẽ quay lại", content: "Phòng sạch sẽ, thơm tho, view đẹp hơn cả ảnh. Nhân viên lễ tân nhiệt tình, hỗ trợ check-in sớm cho gia đình mình. Bữa sáng đa dạng, nhiều món Việt ngon." },
  { title: "Vị trí thuận tiện", content: "Đi bộ vài phút là tới các điểm tham quan và quán ăn nổi tiếng. Phòng hơi nhỏ so với mong đợi nhưng bù lại rất yên tĩnh, cách âm tốt." },
  { title: "Dịch vụ chuyên nghiệp", content: "Mình đi công tác nên cần chỗ ở yên tĩnh có wifi mạnh – khách sạn đáp ứng hoàn hảo. Quầy lễ tân 24/7 xử lý yêu cầu rất nhanh." },
  { title: "Đáng đồng tiền", content: "Giá hợp lý cho chất lượng nhận được. Hồ bơi rộng, ít người. Điểm trừ nhỏ là thang máy giờ cao điểm phải chờ hơi lâu." },
  { title: "Phù hợp cho gia đình có trẻ nhỏ", content: "Suite gia đình rộng rãi, có góc chơi cho bé. Nhân viên chuẩn bị sẵn giường phụ và đồ dùng trẻ em mà không cần nhắc." },
  { title: "Trải nghiệm đáng nhớ", content: "Mọi thứ đều chỉn chu từ lúc đặt phòng tới khi trả phòng. Spa rất thư giãn, nhà hàng có món hải sản tươi ngon." },
];
const RATING_BUCKETS = [
  { label: "Tuyệt hảo 9+", minimumRating: 9 },
  { label: "Rất tốt 8+", minimumRating: 8 },
  { label: "Tốt 7+", minimumRating: 7 },
  { label: "Trung bình 5+", minimumRating: 5 },
  { label: "Kém", minimumRating: 0 },
];

interface MockReview extends Review {
  categoryRatings: { cleanliness: number; location: number; service: number; value: number };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

function buildReviews(hotelId: number): MockReview[] {
  const hotelDetail = MOCK_HOTEL_DETAILS.find((candidate) => candidate.summary.id === hotelId);
  if (!hotelDetail) {
    return [];
  }
  const today = new Date();
  return Array.from({ length: REVIEWS_PER_HOTEL }, (_, reviewIndex) => {
    const template =
      reviewIndex === LOWEST_RATED_REVIEW_INDEX
        ? NEUTRAL_TEMPLATE
        : POSITIVE_TEMPLATES[(reviewIndex + hotelId) % POSITIVE_TEMPLATES.length];
    const travelerType = TRAVELER_TYPES[(reviewIndex + hotelId) % TRAVELER_TYPES.length];
    const overallRating = Math.round(clamp(hotelDetail.summary.averageRating + RATING_OFFSETS[reviewIndex], 1, 10) * 10) / 10;
    const baseCategoryRating = Math.round(overallRating);
    return {
      id: hotelId * 100 + reviewIndex,
      authorDisplayName: AUTHORS[(reviewIndex * 5 + hotelId) % AUTHORS.length],
      authorCountry: reviewIndex % 4 === 3 ? "Singapore" : "Việt Nam",
      travelerType: travelerType.code,
      travelerTypeDisplayName: travelerType.displayName,
      roomTypeName: ROOM_TYPE_NAMES[reviewIndex % ROOM_TYPE_NAMES.length],
      stayedOn: format(subDays(today, 9 + reviewIndex * 23 + hotelId * 3), "yyyy-MM-dd"),
      overallRating,
      title: template.title,
      content: template.content,
      categoryRatings: {
        cleanliness: clamp(baseCategoryRating + (reviewIndex % 2), 1, 10),
        location: clamp(baseCategoryRating + 1, 1, 10),
        service: clamp(baseCategoryRating - (reviewIndex % 3 === 0 ? 1 : 0), 1, 10),
        value: clamp(baseCategoryRating - 1 + (reviewIndex % 2), 1, 10),
      },
    };
  });
}

function toPublicReview(mockReview: MockReview): Review {
  const review: Review & { categoryRatings?: unknown } = { ...mockReview };
  delete review.categoryRatings;
  return review;
}

export async function getMockReviews(hotelId: number, page: number, size: number): Promise<PageResponse<Review>> {
  const reviews = buildReviews(hotelId).sort((first, second) => second.stayedOn.localeCompare(first.stayedOn));
  const totalPages = Math.ceil(reviews.length / size);
  return {
    content: reviews.slice(page * size, (page + 1) * size).map(toPublicReview),
    page,
    size,
    totalElements: reviews.length,
    totalPages,
    hasNext: page + 1 < totalPages,
  };
}

export async function getMockReviewSummary(hotelId: number): Promise<ReviewSummary> {
  const hotel = MOCK_HOTEL_DETAILS.find((candidate) => candidate.summary.id === hotelId)?.summary;
  const reviews = buildReviews(hotelId);
  const average = (selector: (review: MockReview) => number) =>
    reviews.length === 0 ? 0 : Math.round((reviews.reduce((sum, review) => sum + selector(review), 0) / reviews.length) * 10) / 10;

  const bucketCounts = RATING_BUCKETS.map(() => 0);
  for (const review of reviews) {
    const bucketIndex = RATING_BUCKETS.findIndex((bucket) => review.overallRating >= bucket.minimumRating);
    bucketCounts[bucketIndex] += 1;
  }
  const ratingDistribution: ReviewRatingBucket[] = RATING_BUCKETS.map((bucket, bucketIndex) => ({
    ...bucket,
    count: bucketCounts[bucketIndex],
    percentage: reviews.length === 0 ? 0 : Math.round((bucketCounts[bucketIndex] * 100) / reviews.length),
  }));

  return {
    averageRating: hotel?.averageRating ?? 0,
    reviewCount: hotel?.reviewCount ?? 0,
    categoryScores: [
      { code: "CLEANLINESS", label: "Sạch sẽ", score: average((review) => review.categoryRatings.cleanliness) },
      { code: "LOCATION", label: "Vị trí", score: average((review) => review.categoryRatings.location) },
      { code: "SERVICE", label: "Dịch vụ", score: average((review) => review.categoryRatings.service) },
      { code: "VALUE", label: "Đáng giá tiền", score: average((review) => review.categoryRatings.value) },
    ],
    ratingDistribution,
  };
}
