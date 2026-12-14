"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { startOfToday } from "date-fns";
import { vi } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { CalendarDays, MapPin, Search, Users } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatShortDate, fromIsoDate, toIsoDate } from "@/lib/format";
import { buildSearchQueryString } from "@/lib/search-parameters";
import type { HotelSearchParameters } from "@/types/hotel";
import { GuestCounter } from "./guest-counter";

const POPULAR_DESTINATIONS = [
  { name: "Đà Nẵng", description: "Biển Mỹ Khê, Bà Nà Hills" },
  { name: "Phú Quốc", description: "Đảo ngọc, resort ven biển" },
  { name: "Hà Nội", description: "Phố cổ, Hồ Hoàn Kiếm" },
  { name: "TP. Hồ Chí Minh", description: "Trung tâm Quận 1, Thảo Điền" },
  { name: "Đà Lạt", description: "Thành phố ngàn hoa" },
  { name: "Hội An", description: "Phố cổ di sản UNESCO" },
];

interface HotelSearchBarProps {
  variant?: "hero" | "compact";
  initialParameters?: HotelSearchParameters;
}

export function HotelSearchBar({ variant = "hero", initialParameters = {} }: HotelSearchBarProps) {
  const router = useRouter();
  const [destination, setDestination] = useState(initialParameters.destination ?? "");
  const [isDestinationListOpen, setIsDestinationListOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const checkInDate = fromIsoDate(initialParameters.checkInDate);
    return checkInDate ? { from: checkInDate, to: fromIsoDate(initialParameters.checkOutDate) } : undefined;
  });
  const [adults, setAdults] = useState(initialParameters.adults ?? 2);
  const [children, setChildren] = useState(initialParameters.children ?? 0);

  const isHero = variant === "hero";

  const filteredDestinations = POPULAR_DESTINATIONS.filter((popularDestination) =>
    popularDestination.name.toLocaleLowerCase("vi").includes(destination.trim().toLocaleLowerCase("vi")),
  );

  const dateSummary = dateRange?.from
    ? `${formatShortDate(dateRange.from)}${dateRange.to ? ` – ${formatShortDate(dateRange.to)}` : ""}`
    : "Thêm ngày";

  const guestSummary = `${adults} người lớn${children > 0 ? `, ${children} trẻ em` : ""}`;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Giữ lại các bộ lọc nâng cao hiện có khi tìm lại từ trang kết quả, nhưng quay về trang đầu.
    const searchParameters: HotelSearchParameters = {
      ...(isHero ? {} : initialParameters),
      destination: destination.trim() || undefined,
      checkInDate: dateRange?.from ? toIsoDate(dateRange.from) : undefined,
      checkOutDate: dateRange?.from && dateRange.to ? toIsoDate(dateRange.to) : undefined,
      adults,
      children: children > 0 ? children : undefined,
      page: undefined,
    };
    router.push(`/search?${buildSearchQueryString(searchParameters)}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      aria-label="Tìm kiếm chỗ nghỉ"
      className={cn(
        "relative flex w-full flex-col bg-white text-left md:flex-row md:items-center",
        isHero
          ? "gap-1 rounded-3xl p-2 shadow-2xl shadow-zinc-950/25 ring-1 ring-zinc-950/5 md:rounded-full"
          : "gap-1 rounded-2xl p-1.5 shadow-lg shadow-zinc-950/5 ring-1 ring-zinc-200 md:rounded-full",
      )}
    >
      {/* Điểm đến */}
      <div className="relative md:flex-[1.4]">
        <SearchSegment isHero={isHero} icon={<MapPin className="size-5" />} label="Điểm đến">
          <input
            type="text"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            onFocus={() => setIsDestinationListOpen(true)}
            onBlur={() => setIsDestinationListOpen(false)}
            placeholder="Bạn muốn đi đâu?"
            aria-label="Điểm đến"
            autoComplete="off"
            className="w-full truncate bg-transparent text-sm font-medium text-zinc-900 outline-none placeholder:font-normal placeholder:text-zinc-400"
          />
        </SearchSegment>

        {isDestinationListOpen && filteredDestinations.length > 0 && (
          <div className="absolute top-full left-0 z-30 mt-3 w-full min-w-80 rounded-2xl border border-zinc-100 bg-white p-2 shadow-2xl animate-in fade-in-0 zoom-in-95">
            <p className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
              Điểm đến phổ biến
            </p>
            <ul>
              {filteredDestinations.map((popularDestination) => (
                <li key={popularDestination.name}>
                  <button
                    type="button"
                    // onMouseDown thay cho onClick để chạy trước sự kiện blur của input.
                    onMouseDown={(event) => {
                      event.preventDefault();
                      setDestination(popularDestination.name);
                      setIsDestinationListOpen(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-zinc-50"
                  >
                    <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
                      <MapPin className="size-4" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-zinc-900">{popularDestination.name}</span>
                      <span className="block text-xs text-zinc-500">{popularDestination.description}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <SegmentDivider />

      {/* Ngày nhận / trả phòng */}
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className="text-left md:flex-[1.2]">
            <SearchSegment isHero={isHero} icon={<CalendarDays className="size-5" />} label="Nhận phòng – Trả phòng">
              <span className={cn("block truncate text-sm font-medium", dateRange?.from ? "text-zinc-900" : "text-zinc-400")}>
                {dateSummary}
              </span>
            </SearchSegment>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto rounded-2xl p-0" align="center" sideOffset={14}>
          <Calendar
            mode="range"
            locale={vi}
            numberOfMonths={2}
            selected={dateRange}
            onSelect={setDateRange}
            disabled={{ before: startOfToday() }}
            defaultMonth={dateRange?.from}
            className="rounded-2xl"
          />
          <div className="flex items-center justify-between border-t px-4 py-3">
            <button
              type="button"
              onClick={() => setDateRange(undefined)}
              className="text-sm font-semibold text-zinc-600 underline-offset-4 hover:underline"
            >
              Xóa ngày
            </button>
            <p className="text-xs text-zinc-500">Chọn ngày nhận phòng và trả phòng</p>
          </div>
        </PopoverContent>
      </Popover>

      <SegmentDivider />

      {/* Số khách */}
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className="text-left md:flex-1">
            <SearchSegment isHero={isHero} icon={<Users className="size-5" />} label="Khách">
              <span className="block truncate text-sm font-medium text-zinc-900">{guestSummary}</span>
            </SearchSegment>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-80 rounded-2xl px-5 py-2" align="end" sideOffset={14}>
          <GuestCounter
            label="Người lớn"
            description="Từ 13 tuổi trở lên"
            value={adults}
            minimum={1}
            maximum={30}
            onChange={setAdults}
          />
          <div className="h-px bg-zinc-100" />
          <GuestCounter
            label="Trẻ em"
            description="Từ 0 đến 12 tuổi"
            value={children}
            minimum={0}
            maximum={20}
            onChange={setChildren}
          />
        </PopoverContent>
      </Popover>

      <Button
        type="submit"
        className={cn(
          "shrink-0 gap-2 rounded-full bg-brand-600 font-semibold text-white shadow-lg shadow-brand-600/30 transition-all hover:bg-brand-700 hover:shadow-brand-700/40 active:scale-[0.98]",
          isHero ? "h-14 px-8 text-base" : "h-11 px-6",
        )}
      >
        <Search className={isHero ? "size-5" : "size-4"} />
        <span>Tìm kiếm</span>
      </Button>
    </form>
  );
}

interface SearchSegmentProps {
  isHero: boolean;
  icon: ReactNode;
  label: string;
  children: ReactNode;
}

function SearchSegment({ isHero, icon, label, children }: SearchSegmentProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-3 rounded-full transition-colors hover:bg-zinc-100/80 focus-within:bg-zinc-100/80",
        isHero ? "px-5 py-3" : "px-4 py-2",
      )}
    >
      <span className="shrink-0 text-brand-600">{icon}</span>
      <div className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-zinc-500">{label}</span>
        {children}
      </div>
    </div>
  );
}

function SegmentDivider() {
  return <span aria-hidden className="mx-1 hidden h-8 w-px shrink-0 bg-zinc-200 md:block" />;
}
