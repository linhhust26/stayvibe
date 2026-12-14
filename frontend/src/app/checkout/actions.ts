"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createBooking } from "@/lib/api/booking-api";
import { ApiError } from "@/lib/api/http-client";
import { getAccessToken } from "@/lib/auth/session";
import type { CheckoutFieldName, CheckoutFormState } from "./checkout-form-state";

const PAYMENT_METHODS = ["PAY_AT_HOTEL", "CREDIT_CARD", "BANK_TRANSFER", "E_WALLET"] as const;

/**
 * Validate lại toàn bộ ở server (không tin dữ liệu từ trình duyệt). Giá KHÔNG được gửi lên –
 * backend tự tính lại từ roomTypeId + ngày + số phòng.
 */
const checkoutSchema = z
  .object({
    idempotencyKey: z.string().min(16).max(64),
    roomTypeId: z.coerce.number().int().positive(),
    checkInDate: z.iso.date(),
    checkOutDate: z.iso.date(),
    numberOfRooms: z.coerce.number().int().min(1).max(5),
    adults: z.coerce.number().int().min(1).max(30),
    children: z.coerce.number().int().min(0).max(20),
    fullName: z.string().trim().min(2, "Vui lòng nhập họ tên đầy đủ").max(150, "Họ tên quá dài"),
    email: z.string().trim().toLowerCase().pipe(z.email("Email không hợp lệ")),
    phoneNumber: z
      .string()
      .transform((value) => value.replace(/[\s.-]/g, ""))
      .pipe(z.string().regex(/^(0|\+84)\d{9,10}$/, "Số điện thoại không hợp lệ (ví dụ 0901234567)")),
    specialRequests: z.string().trim().max(1000, "Yêu cầu đặc biệt tối đa 1000 ký tự").optional(),
    estimatedArrivalTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional()
      .or(z.literal("")),
    paymentMethod: z.enum(PAYMENT_METHODS, { error: "Vui lòng chọn phương thức thanh toán" }),
    cardholderName: z.string().trim().optional(),
    cardLastFourDigits: z.string().optional(),
    acceptTerms: z.literal("on", { error: "Vui lòng đồng ý với điều khoản đặt phòng" }),
  })
  .superRefine((values, context) => {
    if (values.paymentMethod !== "CREDIT_CARD") {
      return;
    }
    if (!values.cardholderName) {
      context.addIssue({ code: "custom", path: ["cardholderName"], message: "Vui lòng nhập tên chủ thẻ" });
    }
    if (!values.cardLastFourDigits || !/^\d{4}$/.test(values.cardLastFourDigits)) {
      context.addIssue({ code: "custom", path: ["cardNumber"], message: "Số thẻ không hợp lệ" });
    }
  });

/** Ánh xạ tên trường lỗi từ backend (guest.email) sang tên trường trên form (email). */
const BACKEND_FIELD_MAPPING: Record<string, CheckoutFieldName> = {
  "guest.fullName": "fullName",
  "guest.email": "email",
  "guest.phoneNumber": "phoneNumber",
  specialRequests: "specialRequests",
  estimatedArrivalTime: "estimatedArrivalTime",
  paymentMethod: "paymentMethod",
  "card.cardholderName": "cardholderName",
  "card.lastFourDigits": "cardNumber",
};

export async function createBookingAction(
  _previousState: CheckoutFormState,
  formData: FormData,
): Promise<CheckoutFormState> {
  const parsedForm = checkoutSchema.safeParse(Object.fromEntries(formData));
  if (!parsedForm.success) {
    const fieldErrors: CheckoutFormState["fieldErrors"] = {};
    for (const issue of parsedForm.error.issues) {
      const fieldName = issue.path[0] as CheckoutFieldName;
      fieldErrors[fieldName] ??= issue.message;
    }
    return { status: "error", message: "Vui lòng kiểm tra lại thông tin đã nhập.", fieldErrors };
  }

  // Token Keycloak lấy ở server từ cookie phiên NextAuth – trình duyệt không tự gửi token lên Server Action.
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return {
      status: "error",
      errorCode: "UNAUTHENTICATED",
      message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để hoàn tất đặt phòng.",
    };
  }

  const values = parsedForm.data;
  let bookingCode: string;
  try {
    const booking = await createBooking({
      idempotencyKey: values.idempotencyKey,
      roomTypeId: values.roomTypeId,
      checkInDate: values.checkInDate,
      checkOutDate: values.checkOutDate,
      numberOfRooms: values.numberOfRooms,
      adults: values.adults,
      children: values.children,
      guest: { fullName: values.fullName, email: values.email, phoneNumber: values.phoneNumber },
      specialRequests: values.specialRequests || undefined,
      estimatedArrivalTime: values.estimatedArrivalTime || undefined,
      paymentMethod: values.paymentMethod,
      card:
        values.paymentMethod === "CREDIT_CARD"
          ? { cardholderName: values.cardholderName!, lastFourDigits: values.cardLastFourDigits! }
          : undefined,
    }, accessToken);
    bookingCode = booking.bookingCode;
  } catch (error) {
    if (error instanceof ApiError) {
      const fieldErrors: CheckoutFormState["fieldErrors"] = {};
      for (const [backendField, message] of Object.entries(error.fieldErrors)) {
        const fieldName = BACKEND_FIELD_MAPPING[backendField];
        if (fieldName) {
          fieldErrors[fieldName] = message;
        }
      }
      if (error.errorCode === "PAYMENT_DECLINED") {
        fieldErrors.cardNumber = error.message;
      }
      if (error.status === 401) {
        return { status: "error", errorCode: "UNAUTHENTICATED", message: "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại." };
      }
      if (error.status === 403) {
        return {
          status: "error",
          errorCode: "ACCESS_DENIED",
          message: "Tài khoản của bạn không có quyền đặt phòng (chỉ tài khoản Khách hàng được đặt).",
        };
      }
      return { status: "error", errorCode: error.errorCode, message: error.message, fieldErrors };
    }
    console.error("Lỗi khi tạo đơn đặt phòng", error);
    return { status: "error", message: "Không thể kết nối hệ thống đặt phòng, vui lòng thử lại sau ít phút." };
  }

  // redirect() hoạt động bằng cách ném exception đặc biệt nên phải gọi ngoài try/catch.
  redirect(`/bookings/${bookingCode}`);
}
