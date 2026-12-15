import Link from "next/link";
import { notFound } from "next/navigation";
import { saveVendor } from "@/app/management-actions";
import { HOTEL_STATUS_LABELS } from "@/components/management/dashboard";
import { OperationForm } from "@/components/management/form";
import { HotelForm, RoomForm, RoomTypeForm } from "@/components/management/property-forms";
import { Empty, Panel } from "@/components/management/workspace";
import { ApiError } from "@/lib/api/http-client";
import { getAmenities } from "@/lib/api/hotel-api";
import { getManagedHotel, getVendorInventory } from "@/lib/api/management-api";
import { requireManagementRole } from "@/lib/auth/management";
import { formatCurrency } from "@/lib/format";

export default async function VendorHotelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const hotelId = Number(id);
  if (!Number.isSafeInteger(hotelId) || hotelId < 1) notFound();
  const { accessToken } = await requireManagementRole("VENDOR");
  const [hotel, inventory, amenities] = await Promise.all([
    getManagedHotel("vendor", hotelId, accessToken), getVendorInventory(hotelId, accessToken), getAmenities(),
  ]).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  return <>
    <header>
      <Link href="/vendor/hotels" className="text-sm text-brand-700 underline">Cơ sở lưu trú</Link>
      <h1 className="mt-1 break-words text-3xl font-bold">{hotel.name}</h1>
      <p className="mt-1 text-zinc-600">{HOTEL_STATUS_LABELS[hotel.status]}{hotel.moderationReason && ` · ${hotel.moderationReason}`}</p>
    </header>
    <Panel title="Hồ sơ và kiểm duyệt">
      {hotel.status === "PENDING_APPROVAL" ? <Empty>Hồ sơ đang chờ quản trị viên kiểm duyệt.</Empty> : <HotelForm hotel={hotel} amenities={amenities} />}
      {(hotel.status === "DRAFT" || hotel.status === "REJECTED") && <div className="mt-4 border-t pt-4">
        <OperationForm action={saveVendor.bind(null, "submit", { hotel: hotelId })} label="Gửi duyệt" confirmText="Gửi hồ sơ cho quản trị viên kiểm duyệt?" />
      </div>}
    </Panel>
    <Panel title="Loại phòng">
      {inventory.roomTypes.length === 0 && <Empty>Chưa có loại phòng.</Empty>}
      {inventory.roomTypes.map((type) => <details key={type.id} className="border-b py-2">
        <summary className="cursor-pointer font-medium">{type.name} · {formatCurrency(type.basePrice)} · {type.active ? "Mở bán" : "Ngừng bán"}</summary>
        <div className="my-4"><RoomTypeForm hotelId={hotelId} roomType={type} amenities={amenities} /></div>
      </details>)}
      <details className="mt-4"><summary className="cursor-pointer font-semibold text-brand-700">Thêm loại phòng</summary>
        <div className="mt-3"><RoomTypeForm hotelId={hotelId} amenities={amenities} /></div></details>
    </Panel>
    <Panel title="Phòng vật lý">
      {inventory.rooms.length === 0 && <Empty>Chưa có phòng vật lý.</Empty>}
      {inventory.rooms.map((room) => <details key={room.id} className="border-b py-2">
        <summary className="cursor-pointer font-medium">{room.roomNumber} · {room.roomTypeName}</summary>
        <div className="my-4"><RoomForm hotelId={hotelId} room={room} roomTypes={inventory.roomTypes} /></div>
      </details>)}
      {inventory.roomTypes.length > 0 && <details className="mt-4"><summary className="cursor-pointer font-semibold text-brand-700">Thêm phòng vật lý</summary>
        <div className="mt-3"><RoomForm hotelId={hotelId} roomTypes={inventory.roomTypes} /></div></details>}
    </Panel>
  </>;
}
