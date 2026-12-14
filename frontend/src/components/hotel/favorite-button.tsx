"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  hotelName: string;
  className?: string;
}

/**
 * Trạng thái yêu thích hiện chỉ lưu cục bộ; sẽ đồng bộ với API wishlist khi có xác thực người dùng.
 */
export function FavoriteButton({ hotelName, className }: FavoriteButtonProps) {
  const [isFavorite, setIsFavorite] = useState(false);

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        setIsFavorite((previousValue) => !previousValue);
      }}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? `Bỏ ${hotelName} khỏi yêu thích` : `Thêm ${hotelName} vào yêu thích`}
      className={cn(
        "grid size-9 place-items-center rounded-full bg-white/90 shadow-md backdrop-blur-sm transition-transform hover:scale-110 active:scale-95",
        className,
      )}
    >
      <Heart
        className={cn(
          "size-4.5 transition-colors",
          isFavorite ? "fill-rose-500 text-rose-500" : "text-zinc-700",
        )}
      />
    </button>
  );
}
