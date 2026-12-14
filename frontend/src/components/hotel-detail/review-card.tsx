import { formatMonthYear, formatRating } from "@/lib/format";
import type { Review } from "@/types/review";

export function ReviewCard({ review }: { review: Review }) {
  return (
    <article className="flex h-full flex-col rounded-2xl bg-white p-5 ring-1 ring-zinc-200">
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-brand-100 to-brand-50 text-base font-bold text-brand-700"
          >
            {review.authorDisplayName.charAt(0)}
          </span>
          <div className="leading-tight">
            <p className="font-semibold text-zinc-900">{review.authorDisplayName}</p>
            <p className="text-xs text-zinc-500">
              {review.authorCountry} · {review.travelerTypeDisplayName}
            </p>
          </div>
        </div>
        <span className="rounded-lg rounded-bl-none bg-brand-700 px-2 py-1 text-sm font-bold text-white">
          {formatRating(review.overallRating)}
        </span>
      </header>
      <h4 className="mt-4 font-semibold text-zinc-900">“{review.title}”</h4>
      <p className="mt-1.5 line-clamp-4 text-sm leading-relaxed text-zinc-600">{review.content}</p>
      <p className="mt-auto pt-4 text-xs text-zinc-400">
        {review.roomTypeName} · Đã ở {formatMonthYear(review.stayedOn).toLowerCase()}
      </p>
    </article>
  );
}
