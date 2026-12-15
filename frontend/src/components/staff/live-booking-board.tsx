"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { applyOperationsAction, type OperationsAction } from "@/app/staff/bookings/actions";
import { BOOKING_STATUS_LABELS, PAYMENT_STATUS_LABELS, vietnamToday } from "@/lib/booking-status";
import { formatCurrency, formatLongDate } from "@/lib/format";
import type { Booking, BookingEvent, BookingEventType } from "@/types/booking";
import { useHotelBookingStream, type StreamConnectionState } from "./use-hotel-booking-stream";

const eventLabels: Record<BookingEventType, string> = {
  BOOKING_CREATED: "Đơn mới",
  BOOKING_PAYMENT_CONFIRMED: "Đã thanh toán",
  BOOKING_CANCELLED: "Đã hủy",
  BOOKING_EXPIRED: "Hết hạn giữ chỗ",
  BOOKING_CHECKED_IN: "Đã nhận phòng",
  BOOKING_CHECKED_OUT: "Đã trả phòng",
  BOOKING_NO_SHOW: "Không đến",
};

const connectionLabels: Record<StreamConnectionState, string> = {
  connecting: "Đang kết nối…",
  connected: "Trực tuyến",
  reconnecting: "Đang kết nối lại…",
  error: "Kết nối bị từ chối",
};

export function LiveBookingBoard({ hotelId, hotelName, initialBookings }: {
  hotelId: number; hotelName: string; initialBookings: Booking[];
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const [activity, setActivity] = useState<BookingEvent[]>([]);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const synchronize = useCallback(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => router.refresh(), 250);
  }, [router]);
  useEffect(() => () => clearTimeout(refreshTimer.current), []);
  const handleEvent = useCallback((event: BookingEvent) => {
    setActivity((current) => [event, ...current.filter((item) => item.eventId !== event.eventId)].slice(0, 15));
    synchronize();
  }, [synchronize]);

  const { connectionState, errorMessage } = useHotelBookingStream(hotelId, session?.accessToken, handleEvent, synchronize);

  return (
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_17rem]">
      <section className="min-w-0 rounded-2xl border bg-white">
        <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <h2 className="font-semibold">Đơn đặt phòng · {hotelName}</h2>
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-sm" role="status">{connectionLabels[connectionState]}</span>
        </header>
        {errorMessage && <p role="alert" className="mx-5 mb-3 text-sm text-rose-700">{errorMessage}</p>}
        {initialBookings.length === 0 ? <p className="border-t p-8 text-center text-zinc-500">Không có đơn phù hợp.</p> : (
          <ul className="divide-y border-t">
            {initialBookings.map((item) => <BookingRow key={item.bookingCode} booking={item} onUpdated={synchronize} />)}
          </ul>
        )}
      </section>
      <aside className="rounded-2xl border bg-white p-5">
        <h2 className="flex items-center gap-2 font-semibold"><BellRing className="size-4 text-brand-600" /> Hoạt động trực tiếp</h2>
        {activity.length === 0 ? <p className="mt-4 text-sm text-zinc-500">Chưa có cập nhật.</p> :
          <ol className="mt-4 grid gap-2" aria-live="polite">{activity.map((event) => (
            <li key={event.eventId} className="text-sm">{eventLabels[event.type]} · <Link href={`/bookings/${event.bookingCode}`} className="font-mono text-brand-700">{event.bookingCode}</Link></li>
          ))}</ol>}
      </aside>
    </div>
  );
}

export function BookingRow({ booking, onUpdated }: { booking: Booking; onUpdated: () => void }) {
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ message: string; error: boolean }>();
  const today = vietnamToday();
  const actions: { id: OperationsAction; label: string }[] = [];

  if (booking.status === "PENDING_PAYMENT") actions.push({ id: "confirm-payment", label: "Đã nhận chuyển khoản" });
  if (booking.status === "CONFIRMED" && today >= booking.checkInDate && today < booking.checkOutDate) {
    actions.push({ id: "CHECKED_IN", label: "Nhận phòng" });
  }
  if (booking.status === "CONFIRMED" && today > booking.checkInDate) actions.push({ id: "NO_SHOW", label: "Khách không đến" });
  if (booking.status === "CHECKED_IN") actions.push({
    id: "CHECKED_OUT",
    label: booking.paymentMethod === "PAY_AT_HOTEL" && booking.paymentStatus === "UNPAID"
      ? "Trả phòng và ghi nhận thanh toán giả lập" : "Trả phòng",
  });
  if ((booking.status === "PENDING_PAYMENT" || booking.status === "CONFIRMED") && today < booking.checkInDate) {
    actions.push({ id: "cancel", label: "Hủy đơn" });
  }

  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:justify-between">
      <div className="min-w-0">
        <Link href={`/bookings/${booking.bookingCode}`} className="font-mono text-sm font-semibold text-brand-700 underline">{booking.bookingCode}</Link>
        <p className="break-words font-medium">{booking.guestFullName} · {booking.hotel.name}</p>
        <p className="text-sm text-zinc-600">{booking.roomTypeName} · {formatLongDate(booking.checkInDate)} – {formatLongDate(booking.checkOutDate)}</p>
        <p className="mt-1 text-sm">{BOOKING_STATUS_LABELS[booking.status]} · {PAYMENT_STATUS_LABELS[booking.paymentStatus]} · {formatCurrency(booking.price.totalAmount)}</p>
        {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-rose-700" : "text-emerald-700"}>{feedback.message}</p>}
      </div>
      <div className="flex flex-wrap items-start gap-2 sm:max-w-[13rem] sm:justify-end">
        {actions.map(({ id, label }) => <Button key={id} type="button" size="sm" variant="outline"
          className="h-auto min-h-8 whitespace-normal"
          disabled={pending}
          onClick={() => {
            if (!window.confirm(`${label} cho đơn ${booking.bookingCode}?`)) return;
            startTransition(async () => {
              const result = await applyOperationsAction(booking.bookingCode, id);
              setFeedback({ error: result.status === "error", message: result.status === "error" ? result.message : "Đã cập nhật đơn." });
              if (result.status === "success") onUpdated();
            });
          }}>{label}</Button>)}
      </div>
    </li>
  );
}
