import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleAlert, Clock, MapPin, ShieldCheck } from "lucide-react";
import { AmenityIcon } from "@/components/hotel/amenity-icon";
import { RatingBadge } from "@/components/hotel/rating-badge";
import { StarRating } from "@/components/hotel/star-rating";
import { HotelPhotoGallery } from "@/components/hotel-detail/hotel-photo-gallery";
import { StaySelectionWidget } from "@/components/hotel-detail/stay-selection-widget";
import { RoomTypeList } from "@/components/hotel-detail/room-type-list";
import { ReviewSection } from "@/components/hotel-detail/review-section";
import { getHotelBySlug } from "@/lib/api/hotel-api";
import { getHotelAvailability } from "@/lib/api/booking-api";
import { getHotelReviewSummary, getHotelReviews } from "@/lib/api/review-api";
import { ApiError } from "@/lib/api/http-client";
import { formatGuestSummary, formatLongDate, formatTime } from "@/lib/format";
import { parseSearchParameters, type RawSearchParameters } from "@/lib/search-parameters";
import type { HotelAvailability } from "@/types/booking";

interface HotelDetailPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParameters>;
}

const SECTION_LINKS = [
  { href: "#overview", label: "Tổng quan" },
  { href: "#rooms", label: "Phòng" },
  { href: "#amenities", label: "Tiện ích" },
  { href: "#policies", label: "Chính sách" },
  { href: "#reviews", label: "Đánh giá" },
];

export async function generateMetadata({ params }: HotelDetailPageProps): Promise<Metadata> {
  const hotelDetail = await getHotelBySlug((await params).slug);
  return {
    title: hotelDetail?.summary.name ?? "Không tìm thấy chỗ nghỉ",
    description: hotelDetail?.description ?? undefined,
  };
}

export default async function HotelDetailPage({ params, searchParams }: HotelDetailPageProps) {
  const [{ slug }, rawSearchParameters] = await Promise.all([params, searchParams]);
  const hotelDetail = await getHotelBySlug(slug);
  if (!hotelDetail) {
    notFound();
  }

  const { summary: hotel, roomTypes } = hotelDetail;
  const stayParameters = parseSearchParameters(rawSearchParameters);
  const adults = stayParameters.adults ?? 2;
  const children = stayParameters.children ?? 0;

  const [availabilityResult, reviewSummary, firstReviewPage] = await Promise.all([
    loadAvailability(hotel.id, stayParameters.checkInDate, stayParameters.checkOutDate, adults, children),
    getHotelReviewSummary(hotel.id),
    getHotelReviews(hotel.id),
  ]);

  const availability = availabilityResult.availability;
  const checkoutBaseQuery = availability
    ? new URLSearchParams({
        hotel: hotel.slug,
        checkInDate: availability.checkInDate,
        checkOutDate: availability.checkOutDate,
        adults: String(adults),
        children: String(children),
      }).toString()
    : "";
  const includesBreakfast = hotel.amenities.some((amenity) => amenity.code === "BREAKFAST");

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 pb-8 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-medium">{hotel.propertyTypeDisplayName}</span>
            <StarRating starRating={hotel.starRating} />
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">{hotel.name}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-zinc-500">
            <MapPin className="size-4 shrink-0" />
            {hotel.addressLine}, {hotel.district ? `${hotel.district}, ` : ""}
            {hotel.city}
          </p>
        </div>
        <a href="#reviews">
          <RatingBadge averageRating={hotel.averageRating} reviewCount={hotel.reviewCount} />
        </a>
      </header>

      <div className="mt-6">
        <HotelPhotoGallery hotelName={hotel.name} imageUrls={hotel.imageUrls} />
      </div>

      <nav
        aria-label="Mục lục trang"
        className="sticky top-[72px] z-30 -mx-4 mt-6 border-b border-zinc-200 bg-background/90 px-4 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
      >
        <ul className="flex gap-6 overflow-x-auto text-sm font-medium">
          {SECTION_LINKS.map((sectionLink) => (
            <li key={sectionLink.href}>
              <a
                href={sectionLink.href}
                className="block border-b-2 border-transparent py-3.5 whitespace-nowrap text-zinc-600 transition-colors hover:border-zinc-900 hover:text-zinc-950"
              >
                {sectionLink.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-14">
          <section id="overview" className="scroll-mt-32">
            <h2 className="text-2xl font-semibold text-zinc-900">Tổng quan</h2>
            <p className="mt-3 leading-relaxed text-zinc-600">{hotelDetail.description}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <OverviewFact icon={<Clock className="size-5" />} label="Nhận phòng" value={`Từ ${formatTime(hotelDetail.checkInTime)}`} />
              <OverviewFact icon={<Clock className="size-5" />} label="Trả phòng" value={`Trước ${formatTime(hotelDetail.checkOutTime)}`} />
              <OverviewFact icon={<ShieldCheck className="size-5" />} label="Đặt phòng" value="Xác nhận tức thì" />
            </div>
          </section>

          <section id="rooms" className="scroll-mt-32">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-2xl font-semibold text-zinc-900">Chọn phòng</h2>
              {availability && (
                <p className="text-sm text-zinc-500">
                  {formatLongDate(availability.checkInDate)} → {formatLongDate(availability.checkOutDate)} ·{" "}
                  {availability.numberOfNights} đêm · {formatGuestSummary(adults, children)}
                </p>
              )}
            </div>

            {availabilityResult.errorMessage && (
              <p className="mb-4 flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <CircleAlert className="size-4 shrink-0" /> {availabilityResult.errorMessage}
              </p>
            )}
            {!availability && !availabilityResult.errorMessage && (
              <p className="mb-4 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
                Chọn ngày nhận và trả phòng để xem phòng trống và tổng giá chính xác.
              </p>
            )}

            <RoomTypeList
              roomTypes={roomTypes}
              availabilities={availability?.roomTypes ?? null}
              numberOfNights={availability?.numberOfNights}
              includesBreakfast={includesBreakfast}
              checkoutBaseQuery={checkoutBaseQuery}
            />
          </section>

          <section id="amenities" className="scroll-mt-32">
            <h2 className="text-2xl font-semibold text-zinc-900">Tiện ích</h2>
            <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
              {hotel.amenities.map((amenity) => (
                <li key={amenity.code} className="flex items-center gap-3 text-sm text-zinc-700">
                  <span className="grid size-10 place-items-center rounded-xl bg-zinc-100 text-brand-600">
                    <AmenityIcon iconName={amenity.iconName} className="size-5" />
                  </span>
                  {amenity.name}
                </li>
              ))}
            </ul>
          </section>

          <section id="policies" className="scroll-mt-32">
            <h2 className="text-2xl font-semibold text-zinc-900">Chính sách chỗ nghỉ</h2>
            <dl className="mt-5 divide-y divide-zinc-200 rounded-2xl ring-1 ring-zinc-200">
              <PolicyRow term="Nhận / trả phòng" description={`Nhận phòng từ ${formatTime(hotelDetail.checkInTime)}, trả phòng trước ${formatTime(hotelDetail.checkOutTime)}.`} />
              <PolicyRow term="Hủy phòng" description="Miễn phí hủy trước ngày nhận phòng. Đơn đã thanh toán sẽ được hoàn tiền về phương thức ban đầu." />
              <PolicyRow term="Thuế & phí" description="Giá hiển thị chưa gồm 5% phí dịch vụ và 8% VAT; tổng cuối cùng được hiển thị rõ ở bước thanh toán." />
              <PolicyRow term="Trẻ em" description="Trẻ em được tính vào sức chứa của phòng. Mỗi phòng cần ít nhất một người lớn." />
            </dl>
          </section>

          <section id="reviews" className="scroll-mt-32">
            <h2 className="mb-5 text-2xl font-semibold text-zinc-900">Đánh giá của khách</h2>
            <ReviewSection hotelId={hotel.id} summary={reviewSummary} firstPage={firstReviewPage} />
          </section>
        </div>

        <aside className="order-first lg:order-none">
          <div className="lg:sticky lg:top-36">
            <StaySelectionWidget
              key={`${stayParameters.checkInDate}-${stayParameters.checkOutDate}-${adults}-${children}`}
              lowestNightlyPrice={hotel.lowestNightlyPrice}
              initialCheckInDate={stayParameters.checkInDate}
              initialCheckOutDate={stayParameters.checkOutDate}
              initialAdults={adults}
              initialChildren={children}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}

async function loadAvailability(
  hotelId: number,
  checkInDate: string | undefined,
  checkOutDate: string | undefined,
  adults: number,
  children: number,
): Promise<{ availability: HotelAvailability | null; errorMessage?: string }> {
  if (!checkInDate || !checkOutDate) {
    return { availability: null };
  }
  try {
    return { availability: await getHotelAvailability(hotelId, { checkInDate, checkOutDate, adults, children }) };
  } catch (error) {
    // Lỗi nghiệp vụ (ngày trong quá khứ, khoảng ngày sai...) hiển thị cho người dùng thay vì làm hỏng trang.
    if (error instanceof ApiError && error.status === 400) {
      return { availability: null, errorMessage: error.message };
    }
    throw error;
  }
}

function OverviewFact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-zinc-200">
      <span className="text-brand-600">{icon}</span>
      <div>
        <p className="text-xs text-zinc-500">{label}</p>
        <p className="text-sm font-semibold text-zinc-900">{value}</p>
      </div>
    </div>
  );
}

function PolicyRow({ term, description }: { term: string; description: string }) {
  return (
    <div className="grid gap-1 px-5 py-4 sm:grid-cols-[180px_1fr]">
      <dt className="text-sm font-semibold text-zinc-900">{term}</dt>
      <dd className="text-sm text-zinc-600">{description}</dd>
    </div>
  );
}
