import Image from "next/image";
import { CalendarCheck, Info } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { StarRating } from "@/components/hotel/star-rating";
import { formatCurrency, formatGuestSummary, formatLongDate, formatTime } from "@/lib/format";
import type { PriceBreakdown } from "@/types/booking";

interface BookingSummaryCardProps {
  hotelName: string;
  hotelAddress: string;
  hotelThumbnailUrl: string | null;
  starRating: number;
  roomTypeName: string;
  checkInDate: string;
  checkOutDate: string;
  checkInTime: string;
  checkOutTime: string;
  adults: number;
  numberOfChildren: number;
  price: PriceBreakdown;
  availableRooms?: number;
}

const LOW_AVAILABILITY_THRESHOLD = 2;

/**
 * Card tổng kết giá. Mọi con số lấy từ API báo giá của backend – frontend không tự tính giá.
 */
export function BookingSummaryCard({
  hotelName,
  hotelAddress,
  hotelThumbnailUrl,
  starRating,
  roomTypeName,
  checkInDate,
  checkOutDate,
  checkInTime,
  checkOutTime,
  adults,
  numberOfChildren,
  price,
  availableRooms,
}: BookingSummaryCardProps) {
  return (
    <section
      aria-label="Tóm tắt đặt phòng"
      className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-zinc-950/5 ring-1 ring-zinc-200"
    >
      <div className="flex gap-4 p-5">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-zinc-100">
          {hotelThumbnailUrl && <Image src={hotelThumbnailUrl} alt={hotelName} fill sizes="80px" className="object-cover" />}
        </div>
        <div className="min-w-0">
          <StarRating starRating={starRating} />
          <h2 className="mt-1 font-semibold leading-snug text-zinc-950">{hotelName}</h2>
          <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500">{hotelAddress}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 border-y border-zinc-100 bg-zinc-50/70">
        <div className="p-4">
          <p className="text-xs text-zinc-500">Nhận phòng</p>
          <p className="text-sm font-semibold text-zinc-900">{formatLongDate(checkInDate)}</p>
          <p className="text-xs text-zinc-500">Từ {formatTime(checkInTime)}</p>
        </div>
        <div className="border-l border-zinc-100 p-4">
          <p className="text-xs text-zinc-500">Trả phòng</p>
          <p className="text-sm font-semibold text-zinc-900">{formatLongDate(checkOutDate)}</p>
          <p className="text-xs text-zinc-500">Trước {formatTime(checkOutTime)}</p>
        </div>
      </div>

      <div className="space-y-1 p-5 text-sm">
        <p className="font-semibold text-zinc-900">
          {price.numberOfRooms} × {roomTypeName}
        </p>
        <p className="text-zinc-500">
          {price.numberOfNights} đêm · {formatGuestSummary(adults, numberOfChildren)}
        </p>
        {availableRooms !== undefined && availableRooms <= LOW_AVAILABILITY_THRESHOLD && (
          <p className="pt-1 text-xs font-semibold text-rose-600">Chỉ còn {availableRooms} phòng trống cho ngày này!</p>
        )}
      </div>

      <Separator />

      <dl className="space-y-2.5 p-5 text-sm">
        <PriceRow
          term={`${formatCurrency(price.nightlyRate)} × ${price.numberOfNights} đêm × ${price.numberOfRooms} phòng`}
          amount={price.subtotalAmount}
        />
        <PriceRow term="Phí dịch vụ (5%)" amount={price.serviceChargeAmount} />
        <PriceRow term="Thuế VAT (8%)" amount={price.valueAddedTaxAmount} />
        <Separator className="my-3" />
        <div className="flex items-end justify-between">
          <dt className="font-semibold text-zinc-900">Tổng cộng</dt>
          <dd className="text-2xl font-bold tracking-tight text-zinc-950">{formatCurrency(price.totalAmount)}</dd>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-zinc-500">
          <Info className="size-3.5" /> Đã bao gồm thuế và phí
        </p>
      </dl>

      <p className="flex items-center gap-2 bg-emerald-50 px-5 py-3 text-xs font-medium text-emerald-700">
        <CalendarCheck className="size-4 shrink-0" /> Hủy miễn phí trước ngày nhận phòng
      </p>
    </section>
  );
}

function PriceRow({ term, amount }: { term: string; amount: number }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-zinc-600">{term}</dt>
      <dd className="font-medium text-zinc-900 tabular-nums">{formatCurrency(amount)}</dd>
    </div>
  );
}
