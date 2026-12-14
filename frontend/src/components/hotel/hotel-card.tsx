import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatRating, getRatingLabel } from "@/lib/format";
import type { HotelSummary } from "@/types/hotel";
import { AmenityIcon } from "./amenity-icon";
import { FavoriteButton } from "./favorite-button";
import { StarRating } from "./star-rating";

const VISIBLE_AMENITY_COUNT = 3;

interface HotelCardProps {
  hotel: HotelSummary;
  priority?: boolean;
}

export function HotelCard({ hotel, priority = false }: HotelCardProps) {
  const visibleAmenities = hotel.amenities.slice(0, VISIBLE_AMENITY_COUNT);
  const hiddenAmenityCount = hotel.amenities.length - visibleAmenities.length;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-200/70 transition-all duration-500 ease-out focus-within:ring-2 focus-within:ring-brand-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-zinc-950/10 hover:ring-zinc-200">
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100">
        {hotel.thumbnailUrl && (
          <Image
            src={hotel.thumbnailUrl}
            alt={hotel.name}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/50 via-transparent to-transparent opacity-60 transition-opacity duration-500 group-hover:opacity-90" />

        <div className="absolute top-3 left-3 flex gap-2">
          <Badge className="rounded-full border-0 bg-white/90 px-2.5 py-1 text-xs font-semibold text-zinc-900 backdrop-blur-sm">
            {hotel.propertyTypeDisplayName}
          </Badge>
        </div>
        <FavoriteButton hotelName={hotel.name} className="absolute top-3 right-3 z-10" />

        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-zinc-950/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
          <span className="rounded-md bg-brand-600 px-1.5 py-0.5">{formatRating(hotel.averageRating)}</span>
          {getRatingLabel(hotel.averageRating)}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <StarRating starRating={hotel.starRating} />
        <h3 className="mt-1.5 line-clamp-1 text-base font-semibold text-zinc-900 transition-colors group-hover:text-brand-700">
          {/* Liên kết phủ toàn bộ thẻ; nút yêu thích nằm trên nhờ z-10 nên không bị lồng trong thẻ <a>. */}
          <Link href={`/hotels/${hotel.slug}`} className="outline-none after:absolute after:inset-0">
            {hotel.name}
          </Link>
        </h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-zinc-500">
          <MapPin className="size-3.5 shrink-0" />
          <span className="line-clamp-1">
            {hotel.district ? `${hotel.district}, ` : ""}
            {hotel.city}
          </span>
        </p>

        <ul className="mt-3 flex flex-wrap gap-1.5">
          {visibleAmenities.map((amenity) => (
            <li
              key={amenity.code}
              className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600"
            >
              <AmenityIcon iconName={amenity.iconName} className="size-3" />
              {amenity.name}
            </li>
          ))}
          {hiddenAmenityCount > 0 && (
            <li className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-500">+{hiddenAmenityCount}</li>
          )}
        </ul>

        <div className="mt-auto flex items-end justify-between pt-4">
          {hotel.lowestNightlyPrice !== null ? (
            <p className="text-sm text-zinc-500">
              Từ{" "}
              <span className="text-lg font-bold text-zinc-950">{formatCurrency(hotel.lowestNightlyPrice)}</span>
              <span className="text-xs"> /đêm</span>
            </p>
          ) : (
            <p className="text-sm text-zinc-500">Liên hệ để biết giá</p>
          )}
        </div>
      </div>
    </article>
  );
}
