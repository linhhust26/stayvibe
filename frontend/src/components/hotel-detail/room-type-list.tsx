import Image from "next/image";
import Link from "next/link";
import { BedDouble, CalendarCheck, Coffee, Maximize2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BED_TYPE_LABELS, formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { RoomTypeAvailability } from "@/types/booking";
import type { RoomType } from "@/types/hotel";
import { RoomSelectionControls } from "./room-selection-controls";

const LOW_AVAILABILITY_THRESHOLD = 2;

interface RoomTypeListProps {
  roomTypes: RoomType[];
  /** Có khi người dùng đã chọn ngày; null nếu chưa chọn hoặc khoảng ngày không hợp lệ. */
  availabilities: RoomTypeAvailability[] | null;
  numberOfNights?: number;
  includesBreakfast: boolean;
  checkoutBaseQuery: string;
}

export function RoomTypeList({
  roomTypes,
  availabilities,
  numberOfNights,
  includesBreakfast,
  checkoutBaseQuery,
}: RoomTypeListProps) {
  const availabilityByRoomTypeId = new Map(
    (availabilities ?? []).map((availability) => [availability.roomTypeId, availability]),
  );

  return (
    <ul className="space-y-4">
      {roomTypes.map((roomType) => {
        const availability = availabilityByRoomTypeId.get(roomType.id);
        const isSoldOut = availability !== undefined && availability.availableRooms === 0;

        return (
          <li
            key={roomType.id}
            className={cn(
              "flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-200 transition-shadow hover:shadow-lg hover:shadow-zinc-950/5 md:flex-row",
              isSoldOut && "opacity-70",
            )}
          >
            <div className="relative aspect-[16/10] shrink-0 bg-zinc-100 md:aspect-auto md:w-60">
              {roomType.imageUrls[0] && (
                <Image src={roomType.imageUrls[0]} alt={roomType.name} fill sizes="(min-width: 768px) 240px, 100vw" className="object-cover" />
              )}
            </div>

            <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row sm:justify-between">
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-zinc-900">{roomType.name}</h3>
                <ul className="grid gap-1.5 text-sm text-zinc-600">
                  <li className="flex items-center gap-2">
                    <Users className="size-4 text-zinc-400" />
                    Tối đa {roomType.maxAdults} người lớn
                    {roomType.maxChildren > 0 ? `, ${roomType.maxChildren} trẻ em` : ""}
                  </li>
                  <li className="flex items-center gap-2">
                    <BedDouble className="size-4 text-zinc-400" />
                    {roomType.bedCount} {BED_TYPE_LABELS[roomType.bedType] ?? roomType.bedType.toLowerCase()}
                  </li>
                  {roomType.areaSquareMeters && (
                    <li className="flex items-center gap-2">
                      <Maximize2 className="size-4 text-zinc-400" /> {roomType.areaSquareMeters} m²
                    </li>
                  )}
                </ul>
                <ul className="flex flex-wrap gap-2 text-xs font-medium">
                  <li className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
                    <CalendarCheck className="size-3.5" /> Hủy miễn phí trước ngày nhận phòng
                  </li>
                  {includesBreakfast && (
                    <li className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
                      <Coffee className="size-3.5" /> Có bữa sáng
                    </li>
                  )}
                </ul>
              </div>

              <div className="flex shrink-0 flex-col justify-between gap-3 border-t border-zinc-100 pt-4 sm:items-end sm:border-t-0 sm:pt-0 sm:text-right">
                <div>
                  {availability && availability.availableRooms > 0 && availability.availableRooms <= LOW_AVAILABILITY_THRESHOLD && (
                    <p className="mb-1 text-xs font-semibold text-rose-600">Chỉ còn {availability.availableRooms} phòng!</p>
                  )}
                  <p className="text-2xl font-bold tracking-tight text-zinc-950">{formatCurrency(roomType.basePrice)}</p>
                  <p className="text-xs text-zinc-500">mỗi đêm, chưa gồm thuế phí</p>
                  {availability && numberOfNights && (
                    <p className="mt-1 text-xs text-zinc-600">
                      Tổng {numberOfNights} đêm: <strong>{formatCurrency(availability.pricePerRoom.totalAmount)}</strong>
                      <span className="text-zinc-400"> (đã gồm thuế phí)</span>
                    </p>
                  )}
                </div>

                {availability === undefined ? (
                  <Button asChild variant="outline" className="h-11 rounded-full px-6 font-semibold">
                    <Link href="#stay-selection">Chọn ngày để đặt</Link>
                  </Button>
                ) : isSoldOut ? (
                  <p className="rounded-full bg-zinc-100 px-4 py-2 text-center text-sm font-semibold text-zinc-500">
                    Hết phòng ngày này
                  </p>
                ) : (
                  <RoomSelectionControls
                    checkoutBaseQuery={checkoutBaseQuery}
                    roomTypeId={roomType.id}
                    availableRooms={availability.availableRooms}
                    defaultNumberOfRooms={availability.minimumRoomsForGuests}
                    totalPricePerRoom={availability.pricePerRoom.totalAmount}
                  />
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
