"use client";

import { useCallback, useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import {
  BadgeCheck,
  BellRing,
  CalendarRange,
  CircleAlert,
  Clock3,
  Loader2,
  Phone,
  Radio,
  TimerOff,
  Undo2,
  Users,
  WifiOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { confirmBankTransferAction } from "@/app/staff/bookings/actions";
import { formatCurrency, formatGuestSummary } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Booking, BookingEvent, BookingEventType, BookingStatus, PaymentMethod, PaymentStatus } from "@/types/booking";
import { useHotelBookingStream, type StreamConnectionState } from "./use-hotel-booking-stream";

interface LiveBookingItem {
  bookingCode: string;
  guestFullName: string;
  guestPhoneNumber: string;
  roomTypeName: string;
  numberOfRooms: number;
  checkInDate: string;
  checkOutDate: string;
  numberOfNights: number;
  adults: number;
  children: number;
  totalAmount: number;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  holdExpiresAt: string | null;
}

interface ActivityEntry {
  eventId: string;
  type: BookingEventType;
  bookingCode: string;
  guestFullName: string;
  occurredAt: string;
}

const STATUS_STYLES: Record<BookingStatus, { label: string; className: string }> = {
  PENDING_PAYMENT: { label: "Chờ chuyển khoản", className: "bg-amber-100 text-amber-800" },
  CONFIRMED: { label: "Đã xác nhận", className: "bg-emerald-100 text-emerald-800" },
  CHECKED_IN: { label: "Đã nhận phòng", className: "bg-sky-100 text-sky-800" },
  CHECKED_OUT: { label: "Đã trả phòng", className: "bg-zinc-100 text-zinc-700" },
  CANCELLED: { label: "Đã hủy", className: "bg-zinc-100 text-zinc-500" },
  EXPIRED: { label: "Hết hạn giữ chỗ", className: "bg-rose-100 text-rose-700" },
  NO_SHOW: { label: "Không đến", className: "bg-zinc-100 text-zinc-500" },
};

const EVENT_LABELS: Record<BookingEventType, { label: string; icon: typeof BellRing; className: string }> = {
  BOOKING_CREATED: { label: "Đơn mới", icon: BellRing, className: "text-brand-700" },
  BOOKING_PAYMENT_CONFIRMED: { label: "Đã thanh toán", icon: BadgeCheck, className: "text-emerald-700" },
  BOOKING_CANCELLED: { label: "Khách hủy", icon: Undo2, className: "text-zinc-600" },
  BOOKING_EXPIRED: { label: "Hết hạn giữ chỗ", icon: TimerOff, className: "text-rose-700" },
};

const CONNECTION_LABELS: Record<StreamConnectionState, { label: string; className: string }> = {
  connecting: { label: "Đang kết nối…", className: "bg-zinc-100 text-zinc-600" },
  connected: { label: "Trực tuyến", className: "bg-emerald-100 text-emerald-700" },
  reconnecting: { label: "Mất kết nối – đang thử lại", className: "bg-amber-100 text-amber-800" },
  error: { label: "Bị từ chối", className: "bg-rose-100 text-rose-700" },
};

const MAXIMUM_ACTIVITY_ENTRIES = 15;
const HIGHLIGHT_DURATION_MILLISECONDS = 8000;

function fromBooking(booking: Booking): LiveBookingItem {
  return {
    bookingCode: booking.bookingCode,
    guestFullName: booking.guestFullName,
    guestPhoneNumber: booking.guestPhoneNumber,
    roomTypeName: booking.roomTypeName,
    numberOfRooms: booking.numberOfRooms,
    checkInDate: booking.checkInDate,
    checkOutDate: booking.checkOutDate,
    numberOfNights: booking.numberOfNights,
    adults: booking.adults,
    children: booking.children,
    totalAmount: booking.price.totalAmount,
    status: booking.status,
    paymentMethod: booking.paymentMethod,
    paymentStatus: booking.paymentStatus,
    holdExpiresAt: booking.holdExpiresAt,
  };
}

function fromEvent(event: BookingEvent): LiveBookingItem {
  return {
    bookingCode: event.bookingCode,
    guestFullName: event.guestFullName,
    guestPhoneNumber: event.guestPhoneNumber,
    roomTypeName: event.roomTypeName,
    numberOfRooms: event.numberOfRooms,
    checkInDate: event.checkInDate,
    checkOutDate: event.checkOutDate,
    numberOfNights: event.numberOfNights,
    adults: event.adults,
    children: event.children,
    totalAmount: event.totalAmount,
    status: event.status,
    paymentMethod: event.paymentMethod,
    paymentStatus: event.paymentStatus,
    holdExpiresAt: event.holdExpiresAt,
  };
}

function upsert(items: LiveBookingItem[], item: LiveBookingItem): LiveBookingItem[] {
  const existingIndex = items.findIndex((candidate) => candidate.bookingCode === item.bookingCode);
  if (existingIndex === -1) {
    return [item, ...items];
  }
  const updated = [...items];
  updated[existingIndex] = item;
  return updated;
}

const dateFormatter = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" });
const timeFormatter = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

function formatStayRange(item: LiveBookingItem): string {
  return `${dateFormatter.format(new Date(item.checkInDate))} → ${dateFormatter.format(new Date(item.checkOutDate))} · ${item.numberOfNights} đêm`;
}

interface LiveBookingBoardProps {
  hotelId: number;
  hotelName: string;
  initialBookings: Booking[];
}

export function LiveBookingBoard({ hotelId, hotelName, initialBookings }: LiveBookingBoardProps) {
  const { data: session } = useSession();
  const [items, setItems] = useState<LiveBookingItem[]>(() => initialBookings.map(fromBooking));
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [highlightedCodes, setHighlightedCodes] = useState<Set<string>>(new Set());

  const highlight = useCallback((bookingCode: string) => {
    setHighlightedCodes((current) => new Set(current).add(bookingCode));
    window.setTimeout(() => {
      setHighlightedCodes((current) => {
        const next = new Set(current);
        next.delete(bookingCode);
        return next;
      });
    }, HIGHLIGHT_DURATION_MILLISECONDS);
  }, []);

  const handleEvent = useCallback(
    (event: BookingEvent) => {
      setItems((current) => upsert(current, fromEvent(event)));
      setActivity((current) =>
        [
          {
            eventId: event.eventId,
            type: event.type,
            bookingCode: event.bookingCode,
            guestFullName: event.guestFullName,
            occurredAt: event.occurredAt,
          },
          ...current.filter((entry) => entry.eventId !== event.eventId),
        ].slice(0, MAXIMUM_ACTIVITY_ENTRIES),
      );
      highlight(event.bookingCode);
    },
    [highlight],
  );

  const { connectionState, errorMessage } = useHotelBookingStream(hotelId, session?.accessToken, handleEvent);
  const connection = CONNECTION_LABELS[connectionState];
  const pendingCount = items.filter((item) => item.status === "PENDING_PAYMENT").length;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
      <section className="rounded-3xl bg-white ring-1 ring-zinc-200">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-6 py-4">
          <div>
            <h2 className="font-semibold text-zinc-950">Đơn đặt phòng · {hotelName}</h2>
            <p className="text-sm text-zinc-500">
              {items.length} đơn gần nhất · <span className="font-medium text-amber-700">{pendingCount} chờ chuyển khoản</span>
            </p>
          </div>
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold", connection.className)}>
            {connectionState === "connected" ? (
              <Radio className="size-3.5 animate-pulse" />
            ) : connectionState === "connecting" ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <WifiOff className="size-3.5" />
            )}
            {connection.label}
          </span>
        </header>

        {errorMessage && (
          <p className="mx-6 mt-4 flex items-center gap-2 rounded-2xl bg-rose-50 p-3 text-sm text-rose-700">
            <CircleAlert className="size-4 shrink-0" /> {errorMessage}
          </p>
        )}

        {items.length === 0 ? (
          <p className="px-6 py-16 text-center text-sm text-zinc-500">
            Chưa có đơn nào. Đơn mới sẽ xuất hiện tại đây ngay khi khách đặt phòng.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {items.map((item) => (
              <BookingRow
                key={item.bookingCode}
                item={item}
                isHighlighted={highlightedCodes.has(item.bookingCode)}
                onConfirmed={(booking) => setItems((current) => upsert(current, fromBooking(booking)))}
              />
            ))}
          </ul>
        )}
      </section>

      <aside className="rounded-3xl bg-white p-6 ring-1 ring-zinc-200 lg:sticky lg:top-24">
        <h2 className="flex items-center gap-2 font-semibold text-zinc-950">
          <BellRing className="size-4 text-brand-600" /> Hoạt động trực tiếp
        </h2>
        <p className="mt-1 text-xs text-zinc-500">RabbitMQ → WebSocket STOMP, không cần tải lại trang.</p>
        {activity.length === 0 ? (
          <p className="mt-6 text-sm text-zinc-400">Đang chờ sự kiện…</p>
        ) : (
          <ol className="mt-4 space-y-3">
            {activity.map((entry) => {
              const eventStyle = EVENT_LABELS[entry.type];
              const EventIcon = eventStyle.icon;
              return (
                <li key={entry.eventId} className="flex gap-3 text-sm animate-in fade-in slide-in-from-top-2">
                  <EventIcon className={cn("mt-0.5 size-4 shrink-0", eventStyle.className)} />
                  <div className="min-w-0">
                    <p className="font-medium text-zinc-900">
                      {eventStyle.label} · <span className="font-mono">{entry.bookingCode}</span>
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {entry.guestFullName} · {timeFormatter.format(new Date(entry.occurredAt))}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </aside>
    </div>
  );
}

interface BookingRowProps {
  item: LiveBookingItem;
  isHighlighted: boolean;
  onConfirmed: (booking: Booking) => void;
}

function BookingRow({ item, isHighlighted, onConfirmed }: BookingRowProps) {
  const [isConfirming, startConfirming] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string>();
  const statusStyle = STATUS_STYLES[item.status];

  function handleConfirm() {
    setErrorMessage(undefined);
    startConfirming(async () => {
      const result = await confirmBankTransferAction(item.bookingCode);
      if (result.status === "success") {
        onConfirmed(result.booking);
      } else {
        setErrorMessage(result.message);
      }
    });
  }

  return (
    <li className={cn("px-6 py-4 transition-colors duration-700", isHighlighted && "bg-brand-50")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-zinc-950">{item.bookingCode}</span>
            <Badge className={cn("rounded-full border-0", statusStyle.className)}>{statusStyle.label}</Badge>
            {isHighlighted && <Badge className="rounded-full bg-brand-600 text-white">Mới cập nhật</Badge>}
          </p>
          <p className="font-medium text-zinc-900">{item.guestFullName}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <CalendarRange className="size-3.5" /> {formatStayRange(item)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" /> {item.numberOfRooms} × {item.roomTypeName} · {formatGuestSummary(item.adults, item.children)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Phone className="size-3.5" /> {item.guestPhoneNumber}
            </span>
          </p>
          {item.status === "PENDING_PAYMENT" && item.holdExpiresAt && (
            <p className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
              <Clock3 className="size-3.5" /> Giữ chỗ đến {timeFormatter.format(new Date(item.holdExpiresAt))}
            </p>
          )}
          {errorMessage && <p className="text-xs font-medium text-rose-600">{errorMessage}</p>}
        </div>

        <div className="flex flex-col items-end gap-2">
          <span className="font-semibold text-zinc-950 tabular-nums">{formatCurrency(item.totalAmount)}</span>
          {item.status === "PENDING_PAYMENT" && (
            <Button
              size="sm"
              onClick={handleConfirm}
              disabled={isConfirming}
              className="rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isConfirming ? <Loader2 className="size-4 animate-spin" /> : <BadgeCheck className="size-4" />}
              Đã nhận chuyển khoản
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
