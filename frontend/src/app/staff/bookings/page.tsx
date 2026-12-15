import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, ServerCrash, ShieldAlert } from "lucide-react";
import { LiveBookingBoard } from "@/components/staff/live-booking-board";
import { getBookingMetrics, getCurrentUser, searchOperationsBookings } from "@/lib/api/back-office-api";
import { BOOKING_STATUS_LABELS, parseBookingStatus } from "@/lib/booking-status";
import { Button } from "@/components/ui/button";
import { isMockApiEnabled } from "@/lib/api/http-client";
import { BACK_OFFICE_ROLES, hasAnyRole, ROLE_LABELS } from "@/lib/auth/roles";
import { getAuthSession } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Bảng đặt phòng trực tiếp",
  robots: { index: false },
};

interface StaffBookingsPageProps {
  searchParams: Promise<{ hotelId?: string; q?: string; status?: string; page?: string }>;
}

/**
 * Màn hình Vận hành / Lễ tân. Bảo vệ 3 lớp: middleware (đăng nhập) → kiểm tra role ở đây (UX)
 * → backend kiểm tra role + quyền theo chi nhánh cho cả REST và WebSocket (lớp quyết định).
 */
export default async function StaffBookingsPage({ searchParams }: StaffBookingsPageProps) {
  const [session, { hotelId, q, status, page }] = await Promise.all([getAuthSession(), searchParams]);
  if (!session?.accessToken || session.error) {
    redirect("/login?callbackUrl=/staff/bookings");
  }

  if (!hasAnyRole(session.user.roles, BACK_OFFICE_ROLES)) {
    return (
      <PageNotice
        icon={<ShieldAlert className="size-7" />}
        title="Không có quyền truy cập"
        description={`Trang này dành cho ${BACK_OFFICE_ROLES.map((role) => ROLE_LABELS[role]).join(", ")}.`}
      />
    );
  }

  if (isMockApiEnabled()) {
    return (
      <PageNotice
        icon={<ServerCrash className="size-7" />}
        title="Cần backend thật"
        description="Thông báo trực tiếp đi qua RabbitMQ và WebSocket của Spring Boot. Đặt STAYVIBE_API_BASE_URL trong .env.local để dùng."
      />
    );
  }

  const currentUser = await getCurrentUser(session.accessToken);
  const hotels = currentUser.operableHotels;
  if (hotels.length === 0) {
    return (
      <PageNotice
        icon={<Building2 className="size-7" />}
        title="Chưa được phân công chi nhánh"
        description="Tài khoản của bạn chưa gắn với khách sạn nào. Liên hệ quản trị viên để được phân công."
      />
    );
  }

  const selectedHotel = hotels.find((hotel) => String(hotel.id) === hotelId) ?? hotels[0];
  const selectedStatus = parseBookingStatus(status);
  const pageNumber = Number(page ?? 0);
  const safePage = Number.isSafeInteger(pageNumber) ? Math.min(100000, Math.max(0, pageNumber)) : 0;
  const [bookings, metrics] = await Promise.all([
    searchOperationsBookings(`/api/v1/staff/hotels/${selectedHotel.id}/bookings/search`, { q, status: selectedStatus, page: safePage }, session.accessToken),
    getBookingMetrics(selectedHotel.id, session.accessToken),
  ]);
  const counts = [
    ["Tổng số đơn", metrics.total], ["Chờ thanh toán", metrics.pendingPayment],
    ["Đã xác nhận", metrics.confirmed], ["Đang lưu trú", metrics.checkedIn],
    ["Nhận phòng hôm nay", metrics.arrivalsToday], ["Trả phòng hôm nay", metrics.departuresToday],
  ];
  function pageHref(target: number) {
    return `/staff/bookings?${new URLSearchParams({ hotelId: String(selectedHotel.id), q: q ?? "", status: selectedStatus ?? "", page: String(target) })}`;
  }

  return (
    <div className="bg-zinc-50">
      <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950">Bảng đặt phòng trực tiếp</h1>
        <p className="mt-1 text-zinc-500">
          Xin chào {currentUser.fullName} · {currentUser.roles.map((role) => ROLE_LABELS[role]).join(", ")}
        </p>

        {hotels.length > 1 && (
          <nav aria-label="Chọn chi nhánh" className="mt-6 flex flex-wrap gap-2">
            {hotels.map((hotel) => (
              <Link
                key={hotel.id}
                href={`/staff/bookings?hotelId=${hotel.id}`}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium ring-1 transition-colors",
                  hotel.id === selectedHotel.id
                    ? "bg-brand-600 text-white ring-brand-600"
                    : "bg-white text-zinc-700 ring-zinc-200 hover:bg-zinc-100",
                )}
              >
                {hotel.name}
              </Link>
            ))}
          </nav>
        )}

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {counts.map(([label, value]) => <div key={label} className="rounded-xl border bg-white p-4">
            <dt className="text-sm text-zinc-600">{label}</dt><dd className="mt-1 text-2xl font-semibold">{value}</dd>
          </div>)}
        </dl>
        <form className="my-5 flex flex-wrap items-end gap-3">
          <input type="hidden" name="hotelId" value={selectedHotel.id} />
          <label className="grid gap-1 text-sm font-medium">Mã đơn hoặc tên khách
            <input name="q" defaultValue={q} maxLength={100} className="rounded-lg border bg-white px-3 py-2" />
          </label>
          <label className="grid gap-1 text-sm font-medium">Trạng thái
            <select name="status" defaultValue={selectedStatus ?? ""} className="rounded-lg border bg-white px-3 py-2">
              <option value="">Tất cả</option>
              {Object.entries(BOOKING_STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <Button type="submit" variant="outline">Tìm đơn</Button>
        </form>
        <div className="mt-6">
          {/* key: đổi chi nhánh thì tạo lại board và kết nối STOMP tới kênh mới. */}
          <LiveBookingBoard
            key={selectedHotel.id}
            hotelId={selectedHotel.id}
            hotelName={selectedHotel.name}
            initialBookings={bookings.content}
          />
          {bookings.totalPages > 1 && <nav aria-label="Phân trang đặt phòng" className="mt-4 flex flex-wrap items-center gap-3">
            {bookings.page > 0 && <Button asChild variant="outline"><Link href={pageHref(Math.min(bookings.page - 1, bookings.totalPages - 1))}>Trang trước</Link></Button>}
            <span className="text-sm">Trang {Math.min(bookings.page + 1, bookings.totalPages)} / {bookings.totalPages}</span>
            {bookings.hasNext && <Button asChild variant="outline"><Link href={pageHref(bookings.page + 1)}>Trang sau</Link></Button>}
          </nav>}
        </div>
      </div>
    </div>
  );
}

function PageNotice({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 pt-40 pb-16 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-zinc-100 text-zinc-700">{icon}</span>
      <h1 className="mt-5 text-2xl font-bold text-zinc-950">{title}</h1>
      <p className="mt-2 text-zinc-500">{description}</p>
    </div>
  );
}
