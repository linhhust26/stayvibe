import { formatNumber, formatRating, getRatingLabel } from "@/lib/format";
import type { PageResponse } from "@/types/hotel";
import type { Review, ReviewSummary } from "@/types/review";
import { ReviewList } from "./review-list";

interface ReviewSectionProps {
  hotelId: number;
  summary: ReviewSummary;
  firstPage: PageResponse<Review>;
}

export function ReviewSection({ hotelId, summary, firstPage }: ReviewSectionProps) {
  return (
    <div className="space-y-8">
      <div className="grid gap-6 rounded-3xl bg-zinc-100/70 p-6 md:grid-cols-[200px_1fr_1fr] md:items-center">
        <div className="text-center md:text-left">
          <p className="text-5xl font-extrabold tracking-tight text-brand-700">{formatRating(summary.averageRating)}</p>
          <p className="mt-1 text-lg font-semibold text-zinc-900">{getRatingLabel(summary.averageRating)}</p>
          <p className="text-sm text-zinc-500">{formatNumber(summary.reviewCount)} đánh giá đã xác thực</p>
        </div>

        <ul className="space-y-3" aria-label="Điểm theo hạng mục">
          {summary.categoryScores.map((categoryScore) => (
            <li key={categoryScore.code}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-zinc-600">{categoryScore.label}</span>
                <span className="font-semibold text-zinc-900">{formatRating(categoryScore.score)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200">
                <div className="h-full rounded-full bg-brand-600" style={{ width: `${categoryScore.score * 10}%` }} />
              </div>
            </li>
          ))}
        </ul>

        <ul className="space-y-2" aria-label="Phân bố điểm đánh giá">
          {summary.ratingDistribution.map((ratingBucket) => (
            <li key={ratingBucket.label} className="grid grid-cols-[100px_1fr_36px] items-center gap-3 text-sm">
              <span className="text-zinc-600">{ratingBucket.label}</span>
              <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200">
                <div className="h-full rounded-full bg-zinc-800" style={{ width: `${ratingBucket.percentage}%` }} />
              </div>
              <span className="text-right text-zinc-500 tabular-nums">{ratingBucket.percentage}%</span>
            </li>
          ))}
        </ul>
      </div>

      <ReviewList hotelId={hotelId} initialPage={firstPage} />
    </div>
  );
}
