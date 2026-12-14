import { cn } from "@/lib/utils";
import { formatNumber, formatRating, getRatingLabel } from "@/lib/format";

interface RatingBadgeProps {
  averageRating: number;
  reviewCount: number;
  layout?: "inline" | "stacked";
  className?: string;
}

export function RatingBadge({ averageRating, reviewCount, layout = "inline", className }: RatingBadgeProps) {
  const isStacked = layout === "stacked";

  return (
    <div className={cn("flex items-center gap-2", isStacked && "flex-row-reverse text-right", className)}>
      <span className="grid h-8 min-w-10 place-items-center rounded-lg rounded-bl-none bg-brand-700 px-2 text-sm font-bold text-white">
        {formatRating(averageRating)}
      </span>
      <div className="leading-tight">
        <p className="text-sm font-semibold text-zinc-900">{getRatingLabel(averageRating)}</p>
        <p className="text-xs text-zinc-500">{formatNumber(reviewCount)} đánh giá</p>
      </div>
    </div>
  );
}
