import "server-only";

import type { PageResponse } from "@/types/hotel";
import type { Review, ReviewSummary } from "@/types/review";
import { getMockReviewSummary, getMockReviews } from "@/lib/mock/mock-review-api";
import { getJson, isMockApiEnabled } from "./http-client";

const REVIEW_REVALIDATE_SECONDS = 300;
export const REVIEW_PAGE_SIZE = 6;

export function getHotelReviews(hotelId: number, page = 0, size = REVIEW_PAGE_SIZE): Promise<PageResponse<Review>> {
  if (isMockApiEnabled()) {
    return getMockReviews(hotelId, page, size);
  }
  return getJson<PageResponse<Review>>(`/api/v1/hotels/${hotelId}/reviews?page=${page}&size=${size}`, {
    revalidateSeconds: REVIEW_REVALIDATE_SECONDS,
  });
}

export function getHotelReviewSummary(hotelId: number): Promise<ReviewSummary> {
  if (isMockApiEnabled()) {
    return getMockReviewSummary(hotelId);
  }
  return getJson<ReviewSummary>(`/api/v1/hotels/${hotelId}/reviews/summary`, {
    revalidateSeconds: REVIEW_REVALIDATE_SECONDS,
  });
}
