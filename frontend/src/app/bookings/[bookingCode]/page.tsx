import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Ban, BadgeCheck, Building2, CalendarCheck, CircleCheck, Clock3, CreditCard, Landmark, MapPin, Phone, TimerOff, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CheckoutSteps } from "@/components/checkout/checkout-steps";
import { CopyBookingCodeButton } from "@/components/booking/copy-booking-code-button";
import { PrintButton } from "@/components/booking/print-button";
import { HoldCountdown } from "@/components/booking/hold-countdown";
import { getBooking, getBookingReviewEligibility } from "@/lib/api/booking-api";
import { getAuthSession } from "@/lib/auth/session";
import { BookingReviewForm, CancelBookingButton } from "@/components/booking/booking-actions";
import { BOOKING_STATUS_LABELS, vietnamToday } from "@/lib/booking-status";
import { formatCurrency, formatGuestSummary, formatLongDate, formatTime } from "@/lib/format";
import type { Booking, PaymentMethod } from "@/types/booking";

export const metadata: Metadata = {
  title: "Xác nhận đặt phòng",
  robots: { index: false },
};

interface BookingConfirmationPageProps {
  params: Promise<{ bookingCode: string }>;
}

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CREDIT_CARD: "Thẻ tín dụng / ghi nợ",
  E_WALLET: "Ví điện tử",
  BANK_TRANSFER: "Chuyển khoản ngân hàng",
  PAY_AT_HOTEL: "Thanh toán tại khách sạn",
};

function heroContent(booking: Booking) {
  switch (booking.status) {
    case "CANCELLED":
      return { icon: <Ban className="size-8" />, title: "Đơn đặt phòng đã được hủy", description: "Phòng đã được trả lại cho khách sạn." };
    case "EXPIRED":
      return {
        icon: <TimerOff className="size-8" />,
        title: "Đơn đã hết hạn giữ chỗ",
        description: "Hệ thống chưa nhận được thanh toán trong thời hạn nên đã tự động hủy giữ chỗ và mở lại phòng.",
      };
    case "PENDING_PAYMENT":
      return {
        icon: <Clock3 className="size-8" />,
        title: "Đã giữ chỗ – chờ thanh toán",
        description: `Phòng tại ${booking.hotel.name} đang được giữ cho bạn. Hoàn tất chuyển khoản để xác nhận đơn.`,
      };
    case "CHECKED_IN":
    case "CHECKED_OUT":
    case "NO_SHOW":
      return { icon: <CalendarCheck className="size-8" />, title: BOOKING_STATUS_LABELS[booking.status], description: booking.hotel.name };
    default:
      return {
        icon: <CircleCheck className="size-9" />,
        title: "Đặt phòng thành công!",
        description: `Cảm ơn ${booking.guestFullName}. Kỳ nghỉ của bạn tại ${booking.hotel.name} đã được xác nhận. Email xác nhận kèm mã QR đang được gửi tới ${booking.guestEmail}.`,
      };
  }
}

export default async function BookingConfirmationPage({ params }: BookingConfirmationPageProps) {
  // Middleware đã bắt buộc đăng nhập; backend chỉ trả đơn cho chủ đơn hoặc nhân sự chi nhánh.
  const [{ bookingCode }, session] = await Promise.all([params, getAuthSession()]);
  const accessToken = session?.error ? undefined : session?.accessToken;
  const booking = accessToken ? await getBooking(bookingCode, accessToken) : null;
  if (!booking) {
    notFound();
  }

  const customer = Boolean(session?.user.roles.includes("CUSTOMER"));
  const review = accessToken && customer && booking.status === "CHECKED_OUT"
    ? await getBookingReviewEligibility(booking.bookingCode, accessToken) : null;
  const cancellable = (booking.status === "CONFIRMED" || booking.status === "PENDING_PAYMENT")
    && booking.checkInDate > vietnamToday();
  const isCancelled = booking.status === "CANCELLED" || booking.status === "EXPIRED";
  const hero = heroContent(booking);
  const hotelAddress = [booking.hotel.addressLine, booking.hotel.district, booking.hotel.city].filter(Boolean).join(", ");

  return (
    <div className="bg-zinc-50">
      <div className="mx-auto max-w-4xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <div className="flex justify-center print:hidden">
          <CheckoutSteps currentStepIndex={isCancelled ? 2 : 3} />
        </div>

        <section className="relative mt-8 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-800 to-zinc-950 px-6 py-10 text-center text-white sm:px-10">
          <div aria-hidden className="absolute -top-20 -right-20 size-64 rounded-full bg-brand-500/30 blur-3xl" />
          <div className="relative">
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-white text-brand-700 shadow-xl animate-in zoom-in-50 duration-500">
              {hero.icon}
            </span>
            <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">{hero.title}</h1>
            <p className="mx-auto mt-2 max-w-lg text-brand-100">{hero.description}</p>

            <div className="mx-auto mt-8 inline-flex flex-col items-center gap-3 rounded-2xl bg-white/10 px-8 py-5 ring-1 ring-white/20 backdrop-blur-md">
              <p className="text-xs font-semibold tracking-[0.2em] text-brand-100 uppercase">Mã đặt phòng</p>
              <p className="font-mono text-3xl font-bold tracking-widest sm:text-4xl">{booking.bookingCode}</p>
              <CopyBookingCodeButton bookingCode={booking.bookingCode} />
            </div>
            <p className="mt-4 text-sm text-brand-100/80">
              Vui lòng lưu lại mã này và xuất trình tại quầy lễ tân khi nhận phòng.
            </p>
          </div>
        </section>

        {booking.status === "PENDING_PAYMENT" && booking.holdExpiresAt && (
          <div className="mt-6 print:hidden">
            <HoldCountdown holdExpiresAt={booking.holdExpiresAt} />
          </div>
        )}

        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_320px]">
          <section className="space-y-6 rounded-3xl bg-white p-6 ring-1 ring-zinc-200">
            <div className="flex gap-4">
              <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-zinc-100">
                {booking.hotel.thumbnailUrl && (
                  <Image src={booking.hotel.thumbnailUrl} alt={booking.hotel.name} fill sizes="96px" className="object-cover" />
                )}
              </div>
              <div>
                <Link href={`/hotels/${booking.hotel.slug}`} className="text-lg font-semibold text-zinc-950 hover:text-brand-700">
                  {booking.hotel.name}
                </Link>
                <p className="mt-1 flex items-start gap-1.5 text-sm text-zinc-500">
                  <MapPin className="mt-0.5 size-4 shrink-0" /> {hotelAddress}
                </p>
                {booking.hotel.contactPhone && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-500">
                    <Phone className="size-4" /> {booking.hotel.contactPhone}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 overflow-hidden rounded-2xl ring-1 ring-zinc-200">
              <div className="p-4">
                <p className="text-xs text-zinc-500">Nhận phòng</p>
                <p className="font-semibold text-zinc-900">{formatLongDate(booking.checkInDate)}</p>
                <p className="text-xs text-zinc-500">Từ {formatTime(booking.hotel.checkInTime)}</p>
              </div>
              <div className="border-l border-zinc-200 p-4">
                <p className="text-xs text-zinc-500">Trả phòng</p>
                <p className="font-semibold text-zinc-900">{formatLongDate(booking.checkOutDate)}</p>
                <p className="text-xs text-zinc-500">Trước {formatTime(booking.hotel.checkOutTime)}</p>
              </div>
            </div>

            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <DetailItem term="Phòng" description={`${booking.numberOfRooms} × ${booking.roomTypeName}`} />
              <DetailItem term="Thời gian" description={`${booking.numberOfNights} đêm`} />
              <DetailItem term="Khách" description={formatGuestSummary(booking.adults, booking.children)} />
              <DetailItem term="Người đặt" description={booking.guestFullName} />
              <DetailItem term="Email" description={booking.guestEmail} />
              <DetailItem term="Điện thoại" description={booking.guestPhoneNumber} />
              {booking.estimatedArrivalTime && <DetailItem term="Giờ đến dự kiến" description={booking.estimatedArrivalTime} />}
              {booking.specialRequests && <DetailItem term="Yêu cầu đặc biệt" description={booking.specialRequests} className="sm:col-span-2" />}
            </dl>
          </section>

          <aside className="space-y-6">
            <section className="rounded-3xl bg-white p-6 ring-1 ring-zinc-200">
              <h2 className="font-semibold text-zinc-950">Chi tiết thanh toán</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <PriceRow term="Tiền phòng" amount={booking.price.subtotalAmount} />
                <PriceRow term="Phí dịch vụ (5%)" amount={booking.price.serviceChargeAmount} />
                <PriceRow term="Thuế VAT (8%)" amount={booking.price.valueAddedTaxAmount} />
              </dl>
              <Separator className="my-4" />
              <div className="flex items-end justify-between">
                <span className="font-semibold text-zinc-900">Tổng cộng</span>
                <span className="text-2xl font-bold text-zinc-950">{formatCurrency(booking.price.totalAmount)}</span>
              </div>
              <PaymentStatusPanel booking={booking} />
            </section>

            {cancellable && (
              <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                <CalendarCheck className="size-4 shrink-0" /> Hủy miễn phí trước {formatLongDate(booking.checkInDate)}
              </p>
            )}
          </aside>
        </div>

        {review?.eligible && <BookingReviewForm code={booking.bookingCode} />}
        {review?.submitted && <p className="mt-6 rounded-xl bg-emerald-50 p-4 text-emerald-800" role="status">Bạn đã đánh giá kỳ lưu trú này.</p>}

        <div className="mt-8 flex flex-wrap justify-center gap-3 print:hidden">
          {cancellable && <CancelBookingButton code={booking.bookingCode} />}
          {customer && <Button asChild variant="outline"><Link href="/bookings">Lịch sử đặt phòng</Link></Button>}
          <Button asChild className="rounded-full bg-brand-600 px-6 font-semibold hover:bg-brand-700">
            <Link href="/">Về trang chủ</Link>
          </Button>
          <PrintButton />
        </div>
      </div>
    </div>
  );
}

function PaymentStatusPanel({ booking }: { booking: Booking }) {
  const methodLabel = PAYMENT_METHOD_LABELS[booking.paymentMethod];

  if (booking.paymentStatus === "PAID") {
    const PaymentIcon = booking.paymentMethod === "CREDIT_CARD" ? CreditCard : Wallet;
    return (
      <div className="mt-4 flex items-center gap-3 rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-800">
        <BadgeCheck className="size-5 shrink-0" />
        <span>
          <strong>Đã thanh toán</strong> · <PaymentIcon className="inline size-4" /> {methodLabel}
          {booking.cardLastFourDigits && ` •••• ${booking.cardLastFourDigits}`}
        </span>
      </div>
    );
  }

  if (booking.paymentStatus === "REFUNDED") {
    return <p className="mt-4 rounded-2xl bg-zinc-100 p-3 text-sm text-zinc-700">Đã hoàn tiền về {methodLabel.toLowerCase()}.</p>;
  }

  if (booking.status === "EXPIRED" || booking.status === "CANCELLED") {
    return <p className="mt-4 rounded-2xl bg-zinc-100 p-3 text-sm text-zinc-700">Đơn không còn hiệu lực – không cần thanh toán.</p>;
  }

  if (booking.paymentMethod === "BANK_TRANSFER") {
    return (
      <div className="mt-4 space-y-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
        <p className="flex items-center gap-2 font-semibold">
          <Landmark className="size-4" /> Chờ chuyển khoản
        </p>
        <dl className="space-y-1">
          <div className="flex justify-between gap-2">
            <dt>Ngân hàng</dt>
            <dd className="font-medium">Ngân hàng Demo StayVibe</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Số tài khoản</dt>
            <dd className="font-mono font-medium">0000 1234 5678</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Nội dung</dt>
            <dd className="font-mono font-semibold">{booking.bookingCode}</dd>
          </div>
        </dl>
        <p className="text-xs text-amber-800">Tài khoản minh họa cho môi trường demo – không chuyển tiền thật.</p>
      </div>
    );
  }

  return (
    <p className="mt-4 flex items-center gap-2 rounded-2xl bg-zinc-100 p-3 text-sm text-zinc-700">
      <Building2 className="size-4 shrink-0" /> Thanh toán tại quầy lễ tân khi nhận phòng.
    </p>
  );
}

function DetailItem({ term, description, className }: { term: string; description: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-xs text-zinc-500">{term}</dt>
      <dd className="font-medium break-words text-zinc-900">{description}</dd>
    </div>
  );
}

function PriceRow({ term, amount }: { term: string; amount: number }) {
  return (
    <div className="flex justify-between">
      <dt className="text-zinc-600">{term}</dt>
      <dd className="font-medium text-zinc-900 tabular-nums">{formatCurrency(amount)}</dd>
    </div>
  );
}
