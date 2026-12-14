import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  starRating: number;
  className?: string;
}

export function StarRating({ starRating, className }: StarRatingProps) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`Khách sạn ${starRating} sao`}>
      {Array.from({ length: starRating }, (_, starIndex) => (
        <Star key={starIndex} className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
      ))}
    </span>
  );
}
