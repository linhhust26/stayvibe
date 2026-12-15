"use server";

import { revalidatePath } from "next/cache";
import { cancelBooking, submitBookingReview } from "@/lib/api/booking-api";
import { ApiError } from "@/lib/api/http-client";
import { getAccessToken } from "@/lib/auth/session";

export interface BookingActionResult { success?: boolean; message: string; fieldErrors?: Record<string, string> }

export async function cancelBookingAction(code: string): Promise<BookingActionResult> {
  return withBookingFeedback(code, async (token) => {
    await cancelBooking(code, token);
    return "Đã hủy đơn đặt phòng.";
  });
}

export async function submitReviewAction(code: string, _previous: BookingActionResult, form: FormData): Promise<BookingActionResult> {
  return withBookingFeedback(code, async (token) => {
    await submitBookingReview(code, {
      title: String(form.get("title") ?? "").trim(),
      content: String(form.get("content") ?? "").trim(),
      travelerType: String(form.get("travelerType") ?? ""),
      overallRating: Number(form.get("overallRating")),
      cleanlinessRating: Number(form.get("cleanlinessRating")),
      locationRating: Number(form.get("locationRating")),
      serviceRating: Number(form.get("serviceRating")),
      valueRating: Number(form.get("valueRating")),
    }, token);
    revalidatePath("/hotels/[slug]", "page");
    revalidatePath("/search");
    revalidatePath("/");
    return "Cảm ơn bạn đã gửi đánh giá.";
  });
}

async function withBookingFeedback(code: string, action: (token: string) => Promise<string>): Promise<BookingActionResult> {
  const token = await getAccessToken();
  if (!token) return { message: "Phiên đăng nhập đã hết. Vui lòng đăng nhập lại." };
  try {
    const message = await action(token);
    revalidatePath("/bookings");
    revalidatePath(`/bookings/${encodeURIComponent(code)}`);
    return { success: true, message };
  } catch (error) {
    return error instanceof ApiError
      ? { message: error.message, fieldErrors: error.fieldErrors }
      : { message: "Hệ thống chưa xử lý được yêu cầu. Vui lòng thử lại." };
  }
}
