import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HotelCard } from "@/components/hotel/hotel-card";
import type { HotelSummary } from "@/types/hotel";
import { SectionHeading } from "./section-heading";

interface FeaturedHotelsSectionProps {
  hotels: HotelSummary[];
}

export function FeaturedHotelsSection({ hotels }: FeaturedHotelsSectionProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Được yêu thích nhất"
        title="Khách sạn nổi bật"
        description="Những chỗ nghỉ có điểm đánh giá cao nhất từ hàng nghìn lượt lưu trú thực tế."
        action={
          <Link
            href="/search?sortBy=RATING_DESCENDING"
            className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            Xem tất cả
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        }
      />

      {hotels.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {hotels.map((hotel, hotelIndex) => (
            <HotelCard key={hotel.id} hotel={hotel} priority={hotelIndex < 4} />
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-zinc-500">
          Chưa có khách sạn nổi bật nào.
        </p>
      )}
    </section>
  );
}
