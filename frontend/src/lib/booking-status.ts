import type { BookingStatus, PaymentStatus } from "@/types/booking";

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING_PAYMENT: "Chờ thanh toán",
  CONFIRMED: "Đã xác nhận",
  CHECKED_IN: "Đang lưu trú",
  CHECKED_OUT: "Đã trả phòng",
  CANCELLED: "Đã hủy",
  EXPIRED: "Hết hạn",
  NO_SHOW: "Không đến",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
  REFUNDED: "Đã hoàn tiền (giả lập)",
};

export function parseBookingStatus(input: string | undefined): BookingStatus | undefined {
  return Object.hasOwn(BOOKING_STATUS_LABELS, input ?? "") ? (input as BookingStatus) : undefined;
}

export function vietnamToday(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}
