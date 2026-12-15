import Link from "next/link";
import { HOTEL_STATUS_LABELS } from "@/components/management/dashboard";
import { HotelForm } from "@/components/management/property-forms";
import { Empty, Panel } from "@/components/management/workspace";
import { requireManagementRole } from "@/lib/auth/management";
import { getVendorHotels } from "@/lib/api/management-api";
import { getAmenities } from "@/lib/api/hotel-api";

export default async function VendorHotelsPage() {
  const { accessToken } = await requireManagementRole("VENDOR");
  const [hotels, amenities] = await Promise.all([getVendorHotels(accessToken), getAmenities()]);
  return <>
    <h1 className="text-3xl font-bold">Cơ sở lưu trú</h1>
    <Panel title="Danh sách cơ sở">
      {hotels.length === 0 ? <Empty>Bạn chưa đăng ký cơ sở nào.</Empty> :
        <ul className="divide-y">{hotels.map((hotel) => <li key={hotel.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div className="min-w-0"><Link className="break-words font-semibold text-brand-700 underline" href={`/vendor/hotels/${hotel.id}`}>{hotel.name}</Link>
            <p className="text-sm text-zinc-600">{hotel.city} · {hotel.addressLine}</p></div>
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-sm">{HOTEL_STATUS_LABELS[hotel.status]}</span>
        </li>)}</ul>}
    </Panel>
    <Panel title="Thêm cơ sở"><HotelForm amenities={amenities} /></Panel>
  </>;
}
