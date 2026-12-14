export type CheckoutFieldName =
  | "fullName"
  | "email"
  | "phoneNumber"
  | "specialRequests"
  | "estimatedArrivalTime"
  | "paymentMethod"
  | "cardholderName"
  | "cardNumber"
  | "cardExpiry"
  | "cardSecurityCode"
  | "acceptTerms";

export interface CheckoutFormState {
  status: "idle" | "error";
  message?: string;
  /** ROOM_UNAVAILABLE: hiển thị lối quay lại chọn phòng khác thay vì chỉ báo lỗi. */
  errorCode?: string;
  fieldErrors?: Partial<Record<CheckoutFieldName, string>>;
}

export const INITIAL_CHECKOUT_FORM_STATE: CheckoutFormState = { status: "idle" };
