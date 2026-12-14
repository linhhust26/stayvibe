"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { startOfToday } from "date-fns";
import { vi } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { CalendarDays, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { GuestCounter } from "@/components/search/guest-counter";
import { formatCurrency, formatGuestSummary, formatShortDate, fromIsoDate, toIsoDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface StaySelectionWidgetProps {
  lowestNightlyPrice: number | null;
  initialCheckInDate?: string;
  initialCheckOutDate?: string;
  initialAdults?: number;
  initialChildren?: number;
}

/**
 * Widget cố định bên phải trang chi tiết: chọn ngày + số khách rồi ghi lên URL để
 * Server Component tải lại kho phòng trống cho khoảng ngày mới.
 */
export function StaySelectionWidget({
  lowestNightlyPrice,
  initialCheckInDate,
  initialCheckOutDate,
  initialAdults = 2,
  initialChildren = 0,
}: StaySelectionWidgetProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const checkInDate = fromIsoDate(initialCheckInDate);
    return checkInDate ? { from: checkInDate, to: fromIsoDate(initialCheckOutDate) } : undefined;
  });
  const [adults, setAdults] = useState(initialAdults);
  const [children, setChildren] = useState(initialChildren);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const isDateRangeComplete = Boolean(dateRange?.from && dateRange?.to);

  function applySelection() {
    if (!dateRange?.from || !dateRange.to) {
      setIsCalendarOpen(true);
      return;
    }
    const queryString = new URLSearchParams({
      checkInDate: toIsoDate(dateRange.from),
      checkOutDate: toIsoDate(dateRange.to),
      adults: String(adults),
      children: String(children),
    });
    router.push(`${pathname}?${queryString}#rooms`);
  }

  return (
    <div id="stay-selection" className="scroll-mt-28 rounded-3xl bg-white p-6 shadow-xl shadow-zinc-950/5 ring-1 ring-zinc-200">
      {lowestNightlyPrice !== null && (
        <p className="text-sm text-zinc-500">
          Giá từ <span className="text-2xl font-bold text-zinc-950">{formatCurrency(lowestNightlyPrice)}</span> /đêm
        </p>
      )}

      <div className="mt-5 overflow-hidden rounded-2xl ring-1 ring-zinc-300">
        <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
          <PopoverTrigger asChild>
            <button type="button" className="grid w-full grid-cols-2 text-left">
              <DateCell label="Nhận phòng" value={dateRange?.from ? formatShortDate(dateRange.from) : undefined} />
              <DateCell
                label="Trả phòng"
                value={dateRange?.to ? formatShortDate(dateRange.to) : undefined}
                className="border-l border-zinc-300"
              />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto rounded-2xl p-0" align="end">
            <Calendar
              mode="range"
              locale={vi}
              numberOfMonths={2}
              selected={dateRange}
              onSelect={setDateRange}
              disabled={{ before: startOfToday() }}
              defaultMonth={dateRange?.from}
            />
          </PopoverContent>
        </Popover>

        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className="flex w-full items-center gap-3 border-t border-zinc-300 px-4 py-3 text-left">
              <Users className="size-4 text-brand-600" />
              <span>
                <span className="block text-[11px] font-semibold tracking-wide text-zinc-500 uppercase">Khách</span>
                <span className="block text-sm font-medium text-zinc-900">{formatGuestSummary(adults, children)}</span>
              </span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-80 rounded-2xl px-5 py-2" align="end">
            <GuestCounter label="Người lớn" description="Từ 13 tuổi" value={adults} minimum={1} maximum={30} onChange={setAdults} />
            <div className="h-px bg-zinc-100" />
            <GuestCounter label="Trẻ em" description="0 – 12 tuổi" value={children} minimum={0} maximum={20} onChange={setChildren} />
          </PopoverContent>
        </Popover>
      </div>

      <Button
        type="button"
        onClick={applySelection}
        className="mt-4 h-12 w-full rounded-full bg-brand-600 text-base font-semibold shadow-lg shadow-brand-600/25 hover:bg-brand-700"
      >
        <Search className="size-4" />
        {isDateRangeComplete ? "Xem phòng trống" : "Chọn ngày lưu trú"}
      </Button>
      <p className="mt-3 text-center text-xs text-zinc-500">Bạn chưa bị trừ tiền ở bước này</p>
    </div>
  );
}

function DateCell({ label, value, className }: { label: string; value?: string; className?: string }) {
  return (
    <span className={cn("flex items-center gap-3 px-4 py-3", className)}>
      <CalendarDays className="size-4 shrink-0 text-brand-600" />
      <span>
        <span className="block text-[11px] font-semibold tracking-wide text-zinc-500 uppercase">{label}</span>
        <span className={cn("block text-sm font-medium", value ? "text-zinc-900" : "text-zinc-400")}>
          {value ?? "Thêm ngày"}
        </span>
      </span>
    </span>
  );
}
