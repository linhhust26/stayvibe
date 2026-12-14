import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, ServerCrash, ShieldAlert } from "lucide-react";
import { LiveBookingBoard } from "@/components/staff/live-booking-board";
import { getCurrentUser, getRecentHotelBookings } from "@/lib/api/back-office-api";
import { isMockApiEnabled } from "@/lib/api/http-client";
import { BACK_OFFICE_ROLES, hasAnyRole, ROLE_LABELS } from "@/lib/auth/roles";
import { getAuthSession } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Bảng đặt phòng trực tiếp",
  robots: { index: false },
};

interface StaffBookingsPageProps {
  searchParams: Promise<{ hotelId?: string }>;
}

/**
 * Màn hình Vận hành / Lễ tân. Bảo vệ 3 lớp: middleware (đăng nhập) → kiểm tra role ở đây (UX)
 * → backend kiểm tra role + quyền theo chi nhánh cho cả REST và WebSocket (lớp quyết định).
 */
export default async function StaffBookingsPage({ searchParams }: StaffBookingsPageProps) {
  const [session, { hotelId }] = await Promise.all([getAuthSession(), searchParams]);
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
  const initialBookings = await getRecentHotelBookings(selectedHotel.id, session.accessToken);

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

        <div className="mt-6">
          {/* key: đổi chi nhánh thì tạo lại board và kết nối STOMP tới kênh mới. */}
          <LiveBookingBoard
            key={selectedHotel.id}
            hotelId={selectedHotel.id}
            hotelName={selectedHotel.name}
            initialBookings={initialBookings}
          />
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
