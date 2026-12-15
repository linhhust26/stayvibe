import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Empty, Pager, Panel } from "@/components/management/workspace";
import { HOTEL_STATUS_LABELS } from "@/components/management/dashboard";
import { requireManagementRole } from "@/lib/auth/management";
import { getAdminHotels } from "@/lib/api/management-api";

export default async function AdminHotelsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const { accessToken } = await requireManagementRole("ADMIN");
  const { status, page } = await searchParams;
  const selected = status && Object.hasOwn(HOTEL_STATUS_LABELS, status) ? status : "";
  const params = (target?: string) => new URLSearchParams({ ...(selected && { status: selected }), page: target ?? "0" });
  const hotels = await getAdminHotels(params(page), accessToken);
  return <>
    <h1 className="text-3xl font-bold">Kiểm duyệt khách sạn</h1>
    <form className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm font-medium">Trạng thái<select className="rounded-md border bg-white p-2" name="status" defaultValue={selected}>
        <option value="">Tất cả trạng thái</option>
        {Object.entries(HOTEL_STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <Button type="submit" variant="outline">Lọc</Button>
    </form>
    <Panel title="Hồ sơ cơ sở lưu trú">
      {hotels.content.length === 0 ? <Empty>Không có hồ sơ phù hợp.</Empty> : <ul className="divide-y">{hotels.content.map((hotel) =>
        <li key={hotel.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div><Link className="font-semibold text-brand-700 underline" href={`/admin/hotels/${hotel.id}`}>{hotel.name}</Link>
            <p className="text-sm text-zinc-600">{hotel.city} · {hotel.ownerName}</p></div>
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-sm">{HOTEL_STATUS_LABELS[hotel.status]}</span>
        </li>,
      )}</ul>}
      <Pager page={hotels} href={(target) => `/admin/hotels?${params(String(target))}`} />
    </Panel>
  </>;
}
