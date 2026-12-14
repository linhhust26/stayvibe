"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/format";

const MAXIMUM_ROOMS_PER_BOOKING = 5;

interface RoomSelectionControlsProps {
  checkoutBaseQuery: string;
  roomTypeId: number;
  availableRooms: number;
  defaultNumberOfRooms: number;
  totalPricePerRoom: number;
}

export function RoomSelectionControls({
  checkoutBaseQuery,
  roomTypeId,
  availableRooms,
  defaultNumberOfRooms,
  totalPricePerRoom,
}: RoomSelectionControlsProps) {
  const maximumSelectableRooms = Math.min(availableRooms, MAXIMUM_ROOMS_PER_BOOKING);
  const [numberOfRooms, setNumberOfRooms] = useState(Math.min(defaultNumberOfRooms, maximumSelectableRooms));

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <div className="flex items-center gap-2">
        <span className="text-xs text-zinc-500">Số phòng</span>
        <Select value={String(numberOfRooms)} onValueChange={(value) => setNumberOfRooms(Number(value))}>
          <SelectTrigger className="h-9 w-20 rounded-full" aria-label="Số phòng">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: maximumSelectableRooms }, (_, index) => index + 1).map((roomCount) => (
              <SelectItem key={roomCount} value={String(roomCount)}>
                {roomCount}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {numberOfRooms > 1 && (
        <p className="text-right text-xs text-zinc-500">
          {numberOfRooms} phòng: <strong className="text-zinc-900">{formatCurrency(totalPricePerRoom * numberOfRooms)}</strong>
        </p>
      )}
      <Button asChild className="h-11 rounded-full bg-brand-600 px-6 font-semibold hover:bg-brand-700">
        <Link href={`/checkout?${checkoutBaseQuery}&roomTypeId=${roomTypeId}&rooms=${numberOfRooms}`}>Chọn phòng</Link>
      </Button>
    </div>
  );
}
