import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { vi } from "date-fns/locale";

const vietnameseDongFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const compactNumberFormatter = new Intl.NumberFormat("vi-VN");

export function formatCurrency(amount: number): string {
  return vietnameseDongFormatter.format(amount);
}

export function formatNumber(value: number): string {
  return compactNumberFormatter.format(value);
}

export function formatRating(averageRating: number): string {
  return averageRating.toFixed(1);
}

/**
 * Nhãn đánh giá theo thang 10, giống cách hiển thị của Agoda/Booking.
 */
export function getRatingLabel(averageRating: number): string {
  if (averageRating >= 9) {
    return "Xuất sắc";
  }
  if (averageRating >= 8) {
    return "Rất tốt";
  }
  if (averageRating >= 7) {
    return "Tốt";
  }
  return "Dễ chịu";
}

export function toIsoDate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function fromIsoDate(isoDate: string | undefined): Date | undefined {
  return isoDate ? parseISO(isoDate) : undefined;
}

export function formatShortDate(date: Date): string {
  return format(date, "dd 'thg' M", { locale: vi });
}

export function countNights(checkInDate?: string, checkOutDate?: string): number | undefined {
  if (!checkInDate || !checkOutDate) {
    return undefined;
  }
  const numberOfNights = differenceInCalendarDays(parseISO(checkOutDate), parseISO(checkInDate));
  return numberOfNights > 0 ? numberOfNights : undefined;
}

/** "T7, 20 thg 12, 2026" */
export function formatLongDate(isoDate: string): string {
  return format(parseISO(isoDate), "EEEEEE, dd 'thg' M, yyyy", { locale: vi });
}

/** "Tháng 9/2026" */
export function formatMonthYear(isoDate: string): string {
  return format(parseISO(isoDate), "'Tháng' M/yyyy");
}

/** "14:00:00" → "14:00" */
export function formatTime(localTime: string): string {
  return localTime.slice(0, 5);
}

export function formatGuestSummary(adults: number, children: number): string {
  return `${adults} người lớn${children > 0 ? `, ${children} trẻ em` : ""}`;
}

export const BED_TYPE_LABELS: Record<string, string> = {
  SINGLE: "giường đơn",
  DOUBLE: "giường đôi",
  QUEEN: "giường Queen",
  KING: "giường King",
  TWIN: "giường đơn (twin)",
  BUNK: "giường tầng",
};
