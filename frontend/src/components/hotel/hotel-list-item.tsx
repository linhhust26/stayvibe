import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/format";
import type { HotelSummary } from "@/types/hotel";
import { AmenityIcon } from "./amenity-icon";
import { FavoriteButton } from "./favorite-button";
import { RatingBadge } from "./rating-badge";
import { StarRating } from "./star-rating";

const VISIBLE_AMENITY_COUNT = 5;

interface HotelListItemProps {
  hotel: HotelSummary;
  numberOfNights?: number;
  /** Query ngày lưu trú/số khách chuyển tiếp sang trang chi tiết để hiển thị phòng trống ngay. */
  stayQueryString?: string;
  priority?: boolean;
}

export function HotelListItem({ hotel, numberOfNights, stayQueryString, priority = false }: HotelListItemProps) {
  const visibleAmenities = hotel.amenities.slice(0, VISIBLE_AMENITY_COUNT);
  const totalPrice =
    hotel.lowestNightlyPrice !== null && numberOfNights ? hotel.lowestNightlyPrice * numberOfNights : undefined;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-200/80 transition-all duration-300 hover:shadow-xl hover:shadow-zinc-950/5 hover:ring-brand-200 sm:flex-row">
      <div className="relative aspect-[16/10] shrink-0 overflow-hidden bg-zinc-100 sm:aspect-auto sm:w-72 lg:w-80">
        {hotel.thumbnailUrl && (
          <Image
            src={hotel.thumbnailUrl}
            alt={hotel.name}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 320px, (min-width: 640px) 288px, 100vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        )}
        <FavoriteButton hotelName={hotel.name} className="absolute top-3 right-3 z-10" />
        {hotel.featured && (
          <Badge className="absolute top-3 left-3 rounded-full border-0 bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white">
            Nổi bật
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5 lg:flex-row">
        <div className="flex-1">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
            <span className="rounded-full bg-zinc-100 px-2 py-0.5">{hotel.propertyTypeDisplayName}</span>
            <StarRating starRating={hotel.starRating} />
          </div>
          <h3 className="mt-2 text-lg font-semibold text-zinc-900 transition-colors group-hover:text-brand-700">
            {/* Liên kết phủ toàn bộ thẻ, trong khi nút yêu thích vẫn bấm được nhờ z-10. */}
            <Link
              href={`/hotels/${hotel.slug}${stayQueryString ? `?${stayQueryString}#rooms` : ""}`}
              className="after:absolute after:inset-0"
            >
              {hotel.name}
            </Link>
          </h3>
          <p className="mt-1 flex items-center gap-1 text-sm text-zinc-500">
            <MapPin className="size-3.5 shrink-0" />
            {hotel.addressLine}, {hotel.district ? `${hotel.district}, ` : ""}
            {hotel.city}
          </p>

          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
            {visibleAmenities.map((amenity) => (
              <li key={amenity.code} className="inline-flex items-center gap-1.5 text-sm text-zinc-600">
                <AmenityIcon iconName={amenity.iconName} className="size-4 text-brand-600" />
                {amenity.name}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-row items-end justify-between gap-4 border-t border-zinc-100 pt-4 lg:w-52 lg:flex-col lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
          <RatingBadge averageRating={hotel.averageRating} reviewCount={hotel.reviewCount} layout="stacked" />

          <div className="text-right">
            {hotel.lowestNightlyPrice !== null ? (
              <>
                <p className="text-xs text-zinc-500">Giá mỗi đêm từ</p>
                <p className="text-2xl font-bold tracking-tight text-zinc-950">
                  {formatCurrency(hotel.lowestNightlyPrice)}
                </p>
                {totalPrice !== undefined && (
                  <p className="text-xs text-zinc-500">
                    Tổng {formatCurrency(totalPrice)} cho {numberOfNights} đêm
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-zinc-500">Liên hệ để biết giá</p>
            )}
            <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
              Xem phòng
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
