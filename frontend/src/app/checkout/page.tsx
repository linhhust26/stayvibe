import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BookingSummaryCard } from "@/components/checkout/booking-summary-card";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { CheckoutSteps } from "@/components/checkout/checkout-steps";
import { getHotelBySlug } from "@/lib/api/hotel-api";
import { getPriceQuote } from "@/lib/api/booking-api";
import { ApiError } from "@/lib/api/http-client";
import { getAuthSession } from "@/lib/auth/session";
import type { RawSearchParameters } from "@/lib/search-parameters";

export const metadata: Metadata = {
  title: "Thanh toán",
  robots: { index: false },
};

interface CheckoutPageProps {
  searchParams: Promise<RawSearchParameters>;
}

function readString(rawParameters: RawSearchParameters, key: string): string | undefined {
  const value = rawParameters[key];
  return Array.isArray(value) ? value[0] : value;
}

function readInteger(rawParameters: RawSearchParameters, key: string, fallback: number): number {
  const parsedValue = Number(readString(rawParameters, key));
  return Number.isInteger(parsedValue) ? parsedValue : fallback;
}

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const [rawParameters, session] = await Promise.all([searchParams, getAuthSession()]);
  const hotelSlug = readString(rawParameters, "hotel");
  const roomTypeId = readInteger(rawParameters, "roomTypeId", 0);
  const checkInDate = readString(rawParameters, "checkInDate");
  const checkOutDate = readString(rawParameters, "checkOutDate");
  const adults = readInteger(rawParameters, "adults", 2);
  const children = readInteger(rawParameters, "children", 0);
  const numberOfRooms = readInteger(rawParameters, "rooms", 1);

  if (!hotelSlug || roomTypeId <= 0 || !checkInDate || !checkOutDate) {
    return (
      <CheckoutProblem
        title="Thiếu thông tin đặt phòng"
        description="Vui lòng chọn khách sạn, ngày lưu trú và loại phòng trước khi thanh toán."
        backHref="/search"
        backLabel="Tìm chỗ nghỉ"
      />
    );
  }

  const hotelDetail = await getHotelBySlug(hotelSlug);
  if (!hotelDetail) {
    notFound();
  }
  const hotel = hotelDetail.summary;
  const hotelPageHref = `/hotels/${hotel.slug}?${new URLSearchParams({
    checkInDate,
    checkOutDate,
    adults: String(adults),
    children: String(children),
  })}#rooms`;

  const roomType = hotelDetail.roomTypes.find((candidate) => candidate.id === roomTypeId);
  if (!roomType) {
    return (
      <CheckoutProblem
        title="Loại phòng không tồn tại"
        description="Loại phòng bạn chọn không thuộc khách sạn này hoặc đã ngừng mở bán."
        backHref={hotelPageHref}
        backLabel="Quay lại khách sạn"
      />
    );
  }

  let quote;
  try {
    quote = await getPriceQuote({ roomTypeId, checkInDate, checkOutDate, numberOfRooms });
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) {
      return (
        <CheckoutProblem title="Không thể báo giá" description={error.message} backHref={hotelPageHref} backLabel="Chọn lại ngày" />
      );
    }
    throw error;
  }

  if (quote.availableRooms < numberOfRooms) {
    return (
      <CheckoutProblem
        title="Phòng vừa hết"
        description={
          quote.availableRooms === 0
            ? `${roomType.name} đã hết phòng trong khoảng ngày bạn chọn.`
            : `${roomType.name} chỉ còn ${quote.availableRooms} phòng, không đủ cho ${numberOfRooms} phòng.`
        }
        backHref={hotelPageHref}
        backLabel="Chọn loại phòng khác"
      />
    );
  }

  return (
    <div className="bg-zinc-50">
      <div className="mx-auto max-w-6xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href={hotelPageHref} className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900">
              <ArrowLeft className="size-4" /> {hotel.name}
            </Link>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950">Hoàn tất đặt phòng</h1>
          </div>
          <CheckoutSteps currentStepIndex={1} />
        </div>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_400px]">
          <div className="order-last lg:order-none">
            <CheckoutForm
              roomTypeId={roomTypeId}
              checkInDate={quote.checkInDate}
              checkOutDate={quote.checkOutDate}
              numberOfRooms={numberOfRooms}
              adults={adults}
              numberOfChildren={children}
              totalAmount={quote.price.totalAmount}
              hotelPageHref={hotelPageHref}
              defaultGuest={{ fullName: session?.user.name ?? "", email: session?.user.email ?? "" }}
            />
          </div>

          {/* Card tổng kết cố định khi cuộn trên desktop. */}
          <aside className="lg:sticky lg:top-24">
            <BookingSummaryCard
              hotelName={hotel.name}
              hotelAddress={[hotel.addressLine, hotel.district, hotel.city].filter(Boolean).join(", ")}
              hotelThumbnailUrl={hotel.thumbnailUrl}
              starRating={hotel.starRating}
              roomTypeName={quote.roomTypeName}
              checkInDate={quote.checkInDate}
              checkOutDate={quote.checkOutDate}
              checkInTime={hotelDetail.checkInTime}
              checkOutTime={hotelDetail.checkOutTime}
              adults={adults}
              numberOfChildren={children}
              price={quote.price}
              availableRooms={quote.availableRooms}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}

interface CheckoutProblemProps {
  title: string;
  description: string;
  backHref: string;
  backLabel: string;
}

function CheckoutProblem({ title, description, backHref, backLabel }: CheckoutProblemProps) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 pt-40 pb-16 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-rose-50 text-rose-600">
        <CircleAlert className="size-7" />
      </span>
      <h1 className="mt-5 text-2xl font-bold text-zinc-950">{title}</h1>
      <p className="mt-2 text-zinc-500">{description}</p>
      <Button asChild className="mt-8 rounded-full bg-brand-600 px-6 hover:bg-brand-700">
        <Link href={backHref}>{backLabel}</Link>
      </Button>
    </div>
  );
}
