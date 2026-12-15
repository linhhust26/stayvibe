import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getBookingHistory } from "@/lib/api/booking-api";
import { getAuthSession } from "@/lib/auth/session";
import { BOOKING_STATUS_LABELS, parseBookingStatus } from "@/lib/booking-status";
import { formatCurrency, formatLongDate } from "@/lib/format";

export const metadata = { title: "Lịch sử đặt phòng", robots: { index: false } };

export default async function BookingsPage({ searchParams }: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  const [session, filters] = await Promise.all([getAuthSession(), searchParams]);
  if (!session?.accessToken || session.error) redirect("/login?callbackUrl=/bookings");

  return (
    <section className="mx-auto min-h-[65vh] max-w-5xl px-4 pt-24 pb-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Lịch sử đặt phòng</h1>
      {session.user.roles.includes("CUSTOMER") ? (
        <BookingHistory accessToken={session.accessToken} page={filters.page} status={filters.status} />
      ) : <p className="mt-4 text-zinc-600">Tính năng này dành cho tài khoản khách hàng.</p>}
    </section>
  );
}

async function BookingHistory({ accessToken, page, status }: { accessToken: string; page?: string; status?: string }) {
  const selected = parseBookingStatus(status);
  const number = Number(page);
  const index = Number.isInteger(number) ? Math.min(100000, Math.max(0, number)) : 0;
  const result = await getBookingHistory({ status: selected, page: index }, accessToken);
  const url = (target: number) => `/bookings?${new URLSearchParams({ ...(selected && { status: selected }), page: String(target) })}`;

  return (
    <>
      <form className="mt-6 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-medium" htmlFor="booking-status">
          Trạng thái
          <select id="booking-status" name="status" defaultValue={selected ?? ""} className="rounded-lg border bg-white px-3 py-2">
            <option value="">Tất cả trạng thái</option>
            {Object.entries(BOOKING_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <Button type="submit" variant="outline">Lọc</Button>
      </form>

      {result.content.length === 0 ? (
        <section className="mt-6 rounded-2xl border border-dashed p-8 text-center">
          <h2 className="font-semibold">Không tìm thấy đơn đặt phòng</h2>
          <Button asChild variant="link"><Link href="/search">Tìm chỗ nghỉ</Link></Button>
        </section>
      ) : (
        <ul className="mt-6 grid gap-4">
          {result.content.map((booking) => (
            <li key={booking.bookingCode} className="flex flex-col gap-3 rounded-2xl border bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-mono text-sm text-brand-700">{booking.bookingCode}</p>
                <h2 className="mt-1 break-words font-semibold">{booking.hotelName}</h2>
                <p className="text-sm text-zinc-600">{booking.roomTypeName} · {formatLongDate(booking.checkInDate)} – {formatLongDate(booking.checkOutDate)}</p>
              </div>
              <div className="shrink-0 text-sm sm:text-right">
                <p>{BOOKING_STATUS_LABELS[booking.status]} · <strong>{formatCurrency(booking.totalAmount)}</strong></p>
                <Link className="mt-2 inline-block font-semibold text-brand-700 underline-offset-4 hover:underline"
                      href={`/bookings/${booking.bookingCode}`}>Xem chi tiết <span className="sr-only">{booking.bookingCode}</span></Link>
              </div>
            </li>
          ))}
        </ul>
      )}
      {result.totalPages > 1 && (
        <nav className="mt-6 flex items-center justify-between gap-2 text-sm" aria-label="Phân trang lịch sử">
          {result.page > 0 ? <Button variant="outline" asChild><Link href={url(Math.min(result.page - 1, result.totalPages - 1))}>Trang trước</Link></Button> : <span />}
          <span>Trang {Math.min(result.page + 1, result.totalPages)} / {result.totalPages}</span>
          {result.hasNext ? <Button variant="outline" asChild><Link href={url(result.page + 1)}>Trang sau</Link></Button> : <span />}
        </nav>
      )}
    </>
  );
}
