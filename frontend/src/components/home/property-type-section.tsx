import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Building, Building2, Gem, House, Palmtree, Tent, type LucideIcon } from "lucide-react";
import { unsplashImageUrl } from "@/lib/mock/mock-data";
import type { PropertyTypeCode, PropertyTypeSummary } from "@/types/hotel";
import { SectionHeading } from "./section-heading";

const PROPERTY_TYPE_VISUALS: Record<PropertyTypeCode, { icon: LucideIcon; imageIdentifier: string; tagline: string }> = {
  HOTEL: { icon: Building2, imageIdentifier: "1542314831-068cd1dbfeeb", tagline: "Tiện nghi giữa lòng phố" },
  RESORT: { icon: Palmtree, imageIdentifier: "1520250497591-112f2f40a3f4", tagline: "Nghỉ dưỡng trọn vẹn" },
  VILLA: { icon: House, imageIdentifier: "1600596542815-ffad4c1539a9", tagline: "Riêng tư cho cả nhóm" },
  APARTMENT: { icon: Building, imageIdentifier: "1522708323590-d24dbb6b0267", tagline: "Ở dài ngày như ở nhà" },
  HOMESTAY: { icon: Tent, imageIdentifier: "1578683010236-d716f9a3f461", tagline: "Đậm chất bản địa" },
  BOUTIQUE: { icon: Gem, imageIdentifier: "1445019980597-93fa8acb246c", tagline: "Thiết kế độc bản" },
};

interface PropertyTypeSectionProps {
  propertyTypes: PropertyTypeSummary[];
}

export function PropertyTypeSection({ propertyTypes }: PropertyTypeSectionProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Loại hình lưu trú"
        title="Bạn thích ở kiểu nào?"
        description="Từ khách sạn 5 sao trung tâm đến homestay giữa núi rừng – chọn phong cách phù hợp với chuyến đi."
      />

      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {propertyTypes.map((propertyType) => {
          const visual = PROPERTY_TYPE_VISUALS[propertyType.code];
          const IconComponent = visual.icon;
          return (
            <li key={propertyType.code}>
              <Link
                href={`/search?propertyTypes=${propertyType.code}`}
                className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-zinc-900"
              >
                <Image
                  src={unsplashImageUrl(visual.imageIdentifier)}
                  alt={propertyType.displayName}
                  fill
                  sizes="(min-width: 1024px) 16vw, (min-width: 768px) 33vw, 50vw"
                  className="object-cover opacity-90 transition-all duration-700 ease-out group-hover:scale-110 group-hover:opacity-100"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/20 to-transparent" />
                <span className="absolute top-3 right-3 grid size-8 translate-y-1 place-items-center rounded-full bg-white/90 text-zinc-900 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                  <ArrowUpRight className="size-4" />
                </span>
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <span className="mb-2 grid size-9 place-items-center rounded-xl bg-white/15 backdrop-blur-md transition-colors group-hover:bg-brand-600">
                    <IconComponent className="size-4.5" />
                  </span>
                  <h3 className="font-semibold">{propertyType.displayName}</h3>
                  <p className="text-xs text-zinc-300">{visual.tagline}</p>
                  <p className="mt-1 text-xs font-medium text-brand-100">{propertyType.hotelCount} chỗ nghỉ</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
