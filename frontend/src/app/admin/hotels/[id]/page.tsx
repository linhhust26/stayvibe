import Link from "next/link";
import { notFound } from "next/navigation";
import { saveAdmin } from "@/app/management-actions";
import { HOTEL_STATUS_LABELS } from "@/components/management/dashboard";
import { OperationForm } from "@/components/management/form";
import { Field, SelectField } from "@/components/management/property-forms";
import { Panel } from "@/components/management/workspace";
import { Textarea } from "@/components/ui/textarea";
import { getManagedHotel } from "@/lib/api/management-api";
import { getAmenities } from "@/lib/api/hotel-api";
import { requireManagementRole } from "@/lib/auth/management";

export default async function AdminHotelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const hotelId = Number(id);
  if (!Number.isSafeInteger(hotelId) || hotelId < 1) notFound();
  const { accessToken } = await requireManagementRole("ADMIN");
  const [hotel, amenities] = await Promise.all([getManagedHotel("admin", hotelId, accessToken), getAmenities()]);
  const options: Record<string, string> = hotel.status === "PENDING_APPROVAL" ? { ACTIVE: "Phê duyệt", REJECTED: "Từ chối" }
    : hotel.status === "ACTIVE" ? { SUSPENDED: "Tạm ngưng" }
    : hotel.status === "SUSPENDED" ? { ACTIVE: "Mở lại" } : {};
  return <>
    <Link className="text-brand-700 underline" href="/admin/hotels?status=PENDING_APPROVAL">Về danh sách kiểm duyệt</Link>
    <h1 className="break-words text-3xl font-bold">{hotel.name}</h1>
    <Panel title="Thông tin hồ sơ">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Chủ cơ sở</dt><dd>{hotel.ownerName}</dd></div>
        <div><dt className="font-semibold">Trạng thái</dt><dd>{HOTEL_STATUS_LABELS[hotel.status]}</dd></div>
        <div><dt className="font-semibold">Địa chỉ</dt><dd>{[hotel.addressLine, hotel.district, hotel.city].filter(Boolean).join(", ")}</dd></div>
        <div><dt className="font-semibold">Loại hình</dt><dd>{hotel.propertyType} · {hotel.starRating} sao</dd></div>
        <div><dt className="font-semibold">Liên hệ</dt><dd className="break-words">{[hotel.contactEmail, hotel.contactPhone].filter(Boolean).join(" · ") || "Chưa cung cấp"}</dd></div>
        <div><dt className="font-semibold">Tiện ích</dt><dd>{amenities.filter((item) => hotel.amenityCodes.includes(item.code)).map((item) => item.name).join(", ") || "Chưa cung cấp"}</dd></div>
      </dl>
      {hotel.description && <p className="mt-4 whitespace-pre-wrap break-words text-sm">{hotel.description}</p>}
      {hotel.imageUrls.length > 0 && <ul className="mt-4 grid gap-1">
        {hotel.imageUrls.map((url, index) => <li key={url}><a href={url} target="_blank" rel="noreferrer" className="text-sm text-brand-700 underline">Xem ảnh {index + 1}</a></li>)}
      </ul>}
      {hotel.moderationReason && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm">Ghi chú kiểm duyệt: {hotel.moderationReason}</p>}
    </Panel>
    {Object.keys(options).length > 0 && <Panel title="Quyết định kiểm duyệt">
      <OperationForm action={saveAdmin.bind(null, "moderate", hotel.id)} label="Lưu quyết định" confirmText="Xác nhận thay đổi trạng thái hồ sơ?">
        <SelectField label="Quyết định" name="status" options={options} />
        <Field label="Lý do (bắt buộc khi từ chối)"><Textarea name="reason" maxLength={500} /></Field>
      </OperationForm>
    </Panel>}
  </>;
}
