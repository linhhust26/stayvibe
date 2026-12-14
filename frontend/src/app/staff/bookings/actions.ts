"use server";

import { confirmBankTransfer } from "@/lib/api/back-office-api";
import { ApiError } from "@/lib/api/http-client";
import { getAccessToken } from "@/lib/auth/session";
import type { Booking } from "@/types/booking";

export type ConfirmTransferResult =
  | { status: "success"; booking: Booking }
  | { status: "error"; message: string };

/** Lễ tân xác nhận đã nhận chuyển khoản – backend kiểm tra role + quyền trên chi nhánh + còn hạn giữ chỗ. */
export async function confirmBankTransferAction(bookingCode: string): Promise<ConfirmTransferResult> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: "error", message: "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại." };
  }
  try {
    return { status: "success", booking: await confirmBankTransfer(bookingCode, accessToken) };
  } catch (error) {
    if (error instanceof ApiError) {
      return { status: "error", message: error.message };
    }
    console.error("Lỗi xác nhận chuyển khoản", error);
    return { status: "error", message: "Không kết nối được hệ thống, vui lòng thử lại." };
  }
}
