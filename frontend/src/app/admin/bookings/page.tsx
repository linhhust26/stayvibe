import { getAdminBranches } from "@/lib/api/management-api";
import { searchOperationsBookings } from "@/lib/api/back-office-api";
import { requireManagementRole } from "@/lib/auth/management";
import { BOOKING_STATUS_LABELS, parseBookingStatus } from "@/lib/booking-status";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Empty, Pager, Panel } from "@/components/management/workspace";
import { BookingList } from "@/components/management/booking-list";

export default async function AdminBookingsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string; hotelId?: string }> }) {
  const { accessToken } = await requireManagementRole("ADMIN");
  const filters = await searchParams;
  const status = parseBookingStatus(filters.status);
  const hotelId = Number(filters.hotelId);
  const endpoint = "/api/v1/admin/bookings";
  const params = new URLSearchParams({ q: filters.q ?? "", status: status ?? "", hotelId: Number.isSafeInteger(hotelId) && hotelId > 0 ? String(hotelId) : "" });
  const [branches, bookings] = await Promise.all([
    getAdminBranches(accessToken),
    searchOperationsBookings(endpoint, { q: filters.q, status, page: Number(filters.page ?? 0), hotelId: Number.isSafeInteger(hotelId) && hotelId > 0 ? hotelId : undefined }, accessToken),
  ]);
  return <>
    <h1 className="text-3xl font-bold">Đặt phòng toàn hệ thống</h1>
    <form className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm font-medium">Mã đơn hoặc tên khách<Input name="q" maxLength={100} defaultValue={filters.q} /></label>
      <label className="grid gap-1 text-sm font-medium">Chi nhánh<select name="hotelId" defaultValue={params.get("hotelId") ?? ""} className="max-w-64 rounded-md border bg-white p-2">
        <option value="">Tất cả</option>{branches.map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name}</option>)}</select></label>
      <label className="grid gap-1 text-sm font-medium">Trạng thái<select name="status" defaultValue={status ?? ""} className="rounded-md border bg-white p-2">
        <option value="">Tất cả</option>{Object.entries(BOOKING_STATUS_LABELS).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
      </select></label><Button variant="outline">Tìm đơn</Button>
    </form>
    <Panel title="Danh sách đơn">
      {bookings.content.length === 0 ? <Empty>Không có đơn phù hợp.</Empty> : <BookingList bookings={bookings.content} />}
      <Pager page={bookings} href={(page) => `/admin/bookings?${new URLSearchParams({ ...Object.fromEntries(params), page: String(page) })}`} />
    </Panel>
  </>;
}
