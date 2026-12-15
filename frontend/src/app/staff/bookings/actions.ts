"use server";

import { changeStayStatus, confirmBankTransfer } from "@/lib/api/back-office-api";
import { cancelBooking } from "@/lib/api/booking-api";
import { ApiError } from "@/lib/api/http-client";
import { getAccessToken } from "@/lib/auth/session";
import type { Booking } from "@/types/booking";

export type ConfirmTransferResult =
  | { status: "success"; booking: Booking }
  | { status: "error"; message: string };

/** Lễ tân xác nhận đã nhận chuyển khoản – backend kiểm tra role + quyền trên chi nhánh + còn hạn giữ chỗ. */
export type OperationsAction = "confirm-payment" | "cancel" | "CHECKED_IN" | "CHECKED_OUT" | "NO_SHOW";

export async function applyOperationsAction(bookingCode: string, action: OperationsAction): Promise<ConfirmTransferResult> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: "error", message: "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại." };
  }
  try {
    const booking = action === "confirm-payment" ? await confirmBankTransfer(bookingCode, accessToken)
      : action === "cancel" ? await cancelBooking(bookingCode, accessToken)
      : await changeStayStatus(bookingCode, action, accessToken);
    return { status: "success", booking };
  } catch (error) {
    if (error instanceof ApiError) {
      return { status: "error", message: error.message };
    }
    console.error("Lỗi cập nhật đơn đặt phòng", error);
    return { status: "error", message: "Không kết nối được hệ thống, vui lòng thử lại." };
  }
}
