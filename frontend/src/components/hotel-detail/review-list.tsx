"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PageResponse } from "@/types/hotel";
import type { Review } from "@/types/review";
import { ReviewCard } from "./review-card";

interface ReviewListProps {
  hotelId: number;
  initialPage: PageResponse<Review>;
}

export function ReviewList({ hotelId, initialPage }: ReviewListProps) {
  const [reviews, setReviews] = useState(initialPage.content);
  const [currentPage, setCurrentPage] = useState(initialPage.page);
  const [hasNext, setHasNext] = useState(initialPage.hasNext);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, startLoading] = useTransition();

  function loadMoreReviews() {
    startLoading(async () => {
      try {
        const response = await fetch(`/api/hotels/${hotelId}/reviews?page=${currentPage + 1}`);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const nextPage = (await response.json()) as PageResponse<Review>;
        setReviews((previousReviews) => [...previousReviews, ...nextPage.content]);
        setCurrentPage(nextPage.page);
        setHasNext(nextPage.hasNext);
        setErrorMessage(null);
      } catch {
        setErrorMessage("Không tải được thêm đánh giá, vui lòng thử lại.");
      }
    });
  }

  if (reviews.length === 0) {
    return <p className="text-sm text-zinc-500">Chưa có đánh giá chi tiết nào.</p>;
  }

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-2">
        {reviews.map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
      </div>
      {errorMessage && <p className="mt-4 text-sm text-rose-600">{errorMessage}</p>}
      {hasNext && (
        <Button
          type="button"
          variant="outline"
          onClick={loadMoreReviews}
          disabled={isLoading}
          className="mt-6 rounded-full px-6 font-semibold"
        >
          {isLoading && <Loader2 className="size-4 animate-spin" />}
          Xem thêm đánh giá
        </Button>
      )}
    </div>
  );
}
