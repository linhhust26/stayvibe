"use client";

import { useActionState, useState, useTransition, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Building2, CircleAlert, CreditCard, Landmark, Loader2, Lock, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createBookingAction } from "@/app/checkout/actions";
import {
  INITIAL_CHECKOUT_FORM_STATE,
  type CheckoutFieldName,
} from "@/app/checkout/checkout-form-state";
import { formatCurrency } from "@/lib/format";
import {
  detectCardBrand,
  digitsOnly,
  formatCardExpiry,
  formatCardNumber,
  isValidCardExpiry,
  isValidCardNumber,
} from "@/lib/payment-card";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "@/types/booking";

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string; description: string; icon: ReactNode }[] = [
  { value: "CREDIT_CARD", label: "Thẻ tín dụng / ghi nợ", description: "Visa, Mastercard, JCB, Amex", icon: <CreditCard className="size-5" /> },
  { value: "E_WALLET", label: "Ví điện tử", description: "MoMo, ZaloPay, VNPay", icon: <Wallet className="size-5" /> },
  { value: "BANK_TRANSFER", label: "Chuyển khoản ngân hàng", description: "Hướng dẫn hiển thị sau khi đặt", icon: <Landmark className="size-5" /> },
  { value: "PAY_AT_HOTEL", label: "Thanh toán tại khách sạn", description: "Trả khi nhận phòng", icon: <Building2 className="size-5" /> },
];

const ARRIVAL_TIME_OPTIONS = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);

interface CheckoutFormProps {
  roomTypeId: number;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adults: number;
  numberOfChildren: number;
  totalAmount: number;
  hotelPageHref: string;
  /** Điền sẵn từ tài khoản Keycloak (claim name / email); khách vẫn sửa được nếu đặt hộ người khác. */
  defaultGuest?: { fullName: string; email: string };
}

export function CheckoutForm({
  roomTypeId,
  checkInDate,
  checkOutDate,
  numberOfRooms,
  adults,
  numberOfChildren,
  totalAmount,
  hotelPageHref,
  defaultGuest,
}: CheckoutFormProps) {
  const [serverState, formAction] = useActionState(createBookingAction, INITIAL_CHECKOUT_FORM_STATE);
  const [isSubmitting, startSubmitting] = useTransition();
  // Sinh một lần cho mỗi lần mở trang: bấm "Đặt phòng" nhiều lần vẫn chỉ tạo một đơn.
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CREDIT_CARD");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [clientErrors, setClientErrors] = useState<Partial<Record<CheckoutFieldName, string>>>({});

  const fieldErrors = { ...serverState.fieldErrors, ...clientErrors };
  const cardBrand = detectCardBrand(cardNumber);

  function validateCardOnClient(formData: FormData): Partial<Record<CheckoutFieldName, string>> {
    if (paymentMethod !== "CREDIT_CARD") {
      return {};
    }
    const errors: Partial<Record<CheckoutFieldName, string>> = {};
    if (!isValidCardNumber(cardNumber)) {
      errors.cardNumber = "Số thẻ không hợp lệ";
    }
    if (!isValidCardExpiry(cardExpiry)) {
      errors.cardExpiry = "Ngày hết hạn không hợp lệ";
    }
    if (!/^\d{3,4}$/.test(String(formData.get("cardSecurityCode") ?? ""))) {
      errors.cardSecurityCode = "Mã CVC gồm 3–4 chữ số";
    }
    return errors;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const errors = validateCardOnClient(formData);
    setClientErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    // Loại bỏ CVC khỏi dữ liệu gửi đi và chỉ gửi 4 số cuối của thẻ.
    formData.delete("cardSecurityCode");
    if (paymentMethod === "CREDIT_CARD") {
      formData.set("cardLastFourDigits", digitsOnly(cardNumber).slice(-4));
    }
    // Gọi action thủ công (thay vì <form action>) để React không tự reset form khi server trả lỗi.
    startSubmitting(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="roomTypeId" value={roomTypeId} />
      <input type="hidden" name="checkInDate" value={checkInDate} />
      <input type="hidden" name="checkOutDate" value={checkOutDate} />
      <input type="hidden" name="numberOfRooms" value={numberOfRooms} />
      <input type="hidden" name="adults" value={adults} />
      <input type="hidden" name="children" value={numberOfChildren} />
      <input type="hidden" name="paymentMethod" value={paymentMethod} />

      {serverState.status === "error" && serverState.message && (
        <div role="alert" className="flex gap-3 rounded-2xl bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-rose-200">
          <CircleAlert className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-semibold">{serverState.message}</p>
            {serverState.errorCode === "ROOM_UNAVAILABLE" && (
              <Link href={hotelPageHref} className="mt-1 inline-block font-semibold underline underline-offset-4">
                Quay lại chọn loại phòng khác
              </Link>
            )}
            {serverState.errorCode === "UNAUTHENTICATED" && (
              <button
                type="button"
                onClick={() => signIn("keycloak", { callbackUrl: window.location.href })}
                className="mt-1 inline-block font-semibold underline underline-offset-4"
              >
                Đăng nhập lại
              </button>
            )}
          </div>
        </div>
      )}

      <FormCard title="Thông tin người đặt" description="Xác nhận đặt phòng sẽ dùng thông tin này">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Họ và tên" htmlFor="fullName" error={fieldErrors.fullName} className="sm:col-span-2">
            <Input id="fullName" name="fullName" defaultValue={defaultGuest?.fullName} autoComplete="name" placeholder="Nguyễn Văn A" required aria-invalid={Boolean(fieldErrors.fullName)} className="h-11 rounded-xl" />
          </FormField>
          <FormField label="Email" htmlFor="email" error={fieldErrors.email}>
            <Input id="email" name="email" type="email" defaultValue={defaultGuest?.email} autoComplete="email" placeholder="ban@email.com" required aria-invalid={Boolean(fieldErrors.email)} className="h-11 rounded-xl" />
          </FormField>
          <FormField label="Số điện thoại" htmlFor="phoneNumber" error={fieldErrors.phoneNumber}>
            <Input id="phoneNumber" name="phoneNumber" type="tel" autoComplete="tel" placeholder="0901 234 567" required aria-invalid={Boolean(fieldErrors.phoneNumber)} className="h-11 rounded-xl" />
          </FormField>
        </div>
      </FormCard>

      <FormCard title="Yêu cầu đặc biệt" description="Khách sạn sẽ cố gắng đáp ứng nhưng không đảm bảo">
        <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
          <FormField label="Ghi chú (không bắt buộc)" htmlFor="specialRequests" error={fieldErrors.specialRequests}>
            <Textarea id="specialRequests" name="specialRequests" maxLength={1000} rows={3} placeholder="Ví dụ: phòng tầng cao, giường phụ cho bé..." className="rounded-xl" />
          </FormField>
          <FormField label="Giờ đến dự kiến" htmlFor="estimatedArrivalTime" error={fieldErrors.estimatedArrivalTime}>
            <Select name="estimatedArrivalTime">
              <SelectTrigger id="estimatedArrivalTime" className="h-11 w-full rounded-xl">
                <SelectValue placeholder="Chưa xác định" />
              </SelectTrigger>
              <SelectContent>
                {ARRIVAL_TIME_OPTIONS.map((arrivalTime) => (
                  <SelectItem key={arrivalTime} value={arrivalTime}>
                    {arrivalTime}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>
      </FormCard>

      <FormCard title="Phương thức thanh toán" description="Mọi giao dịch đều được mã hóa an toàn">
        <RadioGroup
          value={paymentMethod}
          onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}
          className="grid gap-3 sm:grid-cols-2"
          aria-label="Phương thức thanh toán"
        >
          {PAYMENT_OPTIONS.map((paymentOption) => (
            <Label
              key={paymentOption.value}
              htmlFor={`payment-${paymentOption.value}`}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-2xl border p-4 font-normal transition-all",
                paymentMethod === paymentOption.value
                  ? "border-brand-600 bg-brand-50/60 ring-1 ring-brand-600"
                  : "border-zinc-200 hover:border-zinc-400",
              )}
            >
              <RadioGroupItem id={`payment-${paymentOption.value}`} value={paymentOption.value} className="sr-only" />
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", paymentMethod === paymentOption.value ? "bg-brand-600 text-white" : "bg-zinc-100 text-zinc-600")}>
                {paymentOption.icon}
              </span>
              <span>
                <span className="block text-sm font-semibold text-zinc-900">{paymentOption.label}</span>
                <span className="block text-xs text-zinc-500">{paymentOption.description}</span>
              </span>
            </Label>
          ))}
        </RadioGroup>

        {paymentMethod === "CREDIT_CARD" && (
          <div className="mt-5 grid gap-4 rounded-2xl bg-zinc-50 p-4 sm:grid-cols-4">
            <FormField label="Tên chủ thẻ" htmlFor="cardholderName" error={fieldErrors.cardholderName} className="sm:col-span-4">
              <Input id="cardholderName" name="cardholderName" autoComplete="cc-name" placeholder="NGUYEN VAN A" className="h-11 rounded-xl bg-white uppercase" />
            </FormField>
            <FormField label="Số thẻ" htmlFor="cardNumber" error={fieldErrors.cardNumber} className="sm:col-span-2">
              {/* Không có thuộc tính name: số thẻ đầy đủ không bao giờ nằm trong dữ liệu gửi lên server. */}
              <div className="relative">
                <Input
                  id="cardNumber"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  placeholder="4242 4242 4242 4242"
                  value={cardNumber}
                  onChange={(event) => setCardNumber(formatCardNumber(event.target.value))}
                  aria-invalid={Boolean(fieldErrors.cardNumber)}
                  className="h-11 rounded-xl bg-white pr-24 tabular-nums"
                />
                {cardBrand && (
                  <span className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md bg-zinc-900 px-2 py-0.5 text-xs font-bold text-white">
                    {cardBrand}
                  </span>
                )}
              </div>
            </FormField>
            <FormField label="Hết hạn" htmlFor="cardExpiry" error={fieldErrors.cardExpiry}>
              <Input
                id="cardExpiry"
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM/YY"
                value={cardExpiry}
                onChange={(event) => setCardExpiry(formatCardExpiry(event.target.value))}
                aria-invalid={Boolean(fieldErrors.cardExpiry)}
                className="h-11 rounded-xl bg-white tabular-nums"
              />
            </FormField>
            <FormField label="CVC" htmlFor="cardSecurityCode" error={fieldErrors.cardSecurityCode}>
              <Input id="cardSecurityCode" name="cardSecurityCode" inputMode="numeric" autoComplete="cc-csc" maxLength={4} placeholder="123" type="password" aria-invalid={Boolean(fieldErrors.cardSecurityCode)} className="h-11 rounded-xl bg-white" />
            </FormField>
            <p className="flex items-center gap-1.5 text-xs text-zinc-500 sm:col-span-4">
              <Lock className="size-3.5" /> Môi trường demo: dùng thẻ 4242 4242 4242 4242 để thành công, 4000 0000 0000 0002 để thử bị từ chối.
            </p>
          </div>
        )}
        {paymentMethod === "BANK_TRANSFER" && (
          <p className="mt-4 rounded-xl bg-zinc-50 p-4 text-sm text-zinc-600">
            Phòng được giữ cho bạn ngay. Thông tin tài khoản và nội dung chuyển khoản sẽ hiển thị ở trang xác nhận.
          </p>
        )}
        {paymentMethod === "PAY_AT_HOTEL" && (
          <p className="mt-4 rounded-xl bg-zinc-50 p-4 text-sm text-zinc-600">
            Bạn sẽ thanh toán trực tiếp tại quầy lễ tân khi nhận phòng.
          </p>
        )}
      </FormCard>

      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <Checkbox id="acceptTerms" name="acceptTerms" className="mt-0.5 data-[state=checked]:border-brand-600 data-[state=checked]:bg-brand-600" />
          <Label htmlFor="acceptTerms" className="text-sm leading-relaxed font-normal text-zinc-600">
            Tôi đồng ý với Điều khoản sử dụng, Chính sách hủy phòng và Chính sách bảo mật của StayVibe.
          </Label>
        </div>
        {fieldErrors.acceptTerms && <p className="text-sm text-rose-600">{fieldErrors.acceptTerms}</p>}

        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-14 w-full rounded-full bg-brand-600 text-base font-semibold shadow-lg shadow-brand-600/25 hover:bg-brand-700 sm:w-auto sm:px-10"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-5 animate-spin" /> Đang xử lý đặt phòng...
            </>
          ) : (
            <>
              <Lock className="size-4" />
              {paymentMethod === "CREDIT_CARD" || paymentMethod === "E_WALLET"
                ? `Thanh toán ${formatCurrency(totalAmount)}`
                : "Xác nhận đặt phòng"}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

function FormCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-6 ring-1 ring-zinc-200">
      <h2 className="text-lg font-semibold text-zinc-950">{title}</h2>
      <p className="mb-5 text-sm text-zinc-500">{description}</p>
      {children}
    </section>
  );
}

interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

function FormField({ label, htmlFor, error, className, children }: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor} className="text-sm font-medium text-zinc-700">
        {label}
      </Label>
      {children}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}
