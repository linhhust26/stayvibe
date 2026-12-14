"use client";

import { ArrowUpDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { HotelSortOption } from "@/types/hotel";
import { useSearchNavigation } from "./use-search-navigation";

const SORT_OPTION_LABELS: Record<HotelSortOption, string> = {
  RECOMMENDED: "Đề xuất cho bạn",
  PRICE_ASCENDING: "Giá thấp nhất trước",
  PRICE_DESCENDING: "Giá cao nhất trước",
  RATING_DESCENDING: "Đánh giá cao nhất",
  STAR_RATING_DESCENDING: "Hạng sao cao nhất",
};

export function SearchSortSelect() {
  const { parameters, updateParameters } = useSearchNavigation();

  return (
    <Select
      value={parameters.sortBy ?? "RECOMMENDED"}
      onValueChange={(sortOption) =>
        updateParameters({ sortBy: sortOption === "RECOMMENDED" ? undefined : (sortOption as HotelSortOption) })
      }
    >
      <SelectTrigger className="w-56 rounded-full bg-white" aria-label="Sắp xếp kết quả">
        <ArrowUpDown className="size-4 text-zinc-500" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {Object.entries(SORT_OPTION_LABELS).map(([sortOption, label]) => (
          <SelectItem key={sortOption} value={sortOption}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
