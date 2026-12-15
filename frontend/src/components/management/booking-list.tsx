"use client";

import { useRouter } from "next/navigation";
import { BookingRow } from "@/components/staff/live-booking-board";
import type { Booking } from "@/types/booking";

export function BookingList({ bookings }: { bookings: Booking[] }) {
  const router = useRouter();
  return <ul className="divide-y">{bookings.map((item) => <BookingRow booking={item} key={item.bookingCode} onUpdated={() => router.refresh()} />)}</ul>;
}
