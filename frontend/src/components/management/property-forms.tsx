import { saveVendor } from "@/app/management-actions";
import type { ManagedHotel, ManagedRoom, ManagedRoomType } from "@/lib/api/management-api";
import type { Amenity } from "@/types/hotel";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OperationForm } from "./form";

const propertyTypes: Record<string, string> = { HOTEL: "Khách sạn", RESORT: "Khu nghỉ dưỡng", VILLA: "Biệt thự", APARTMENT: "Căn hộ", HOMESTAY: "Homestay", BOUTIQUE: "Boutique" };
const beds: Record<string, string> = { SINGLE: "Giường đơn", DOUBLE: "Giường đôi", QUEEN: "Queen", KING: "King", TWIN: "Hai giường đơn", BUNK: "Giường tầng" };
const roomStates: Record<string, string> = { AVAILABLE: "Sẵn sàng", OCCUPIED: "Đang có khách", CLEANING: "Đang dọn", MAINTENANCE: "Bảo trì", OUT_OF_SERVICE: "Ngừng sử dụng" };

export function HotelForm({ hotel, amenities }: { hotel?: ManagedHotel; amenities: Amenity[] }) {
  return <OperationForm action={saveVendor.bind(null, "hotel", { hotel: hotel?.id })} label={hotel ? "Lưu hồ sơ" : "Tạo khách sạn"}>
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="Tên cơ sở"><Input name="name" required maxLength={200} defaultValue={hotel?.name} /></Field>
      <SelectField label="Loại hình" name="propertyType" options={propertyTypes} value={hotel?.propertyType} />
      <Field label="Địa chỉ"><Input name="addressLine" required maxLength={255} defaultValue={hotel?.addressLine} /></Field>
      <Field label="Thành phố"><Input name="city" required maxLength={100} defaultValue={hotel?.city} /></Field>
      <Field label="Quận / huyện"><Input name="district" maxLength={100} defaultValue={hotel?.district ?? ""} /></Field>
      <Field label="Hạng sao"><Input name="starRating" type="number" min={1} max={5} defaultValue={hotel?.starRating ?? 3} required /></Field>
      <Field label="Điện thoại"><Input name="contactPhone" type="tel" maxLength={20} defaultValue={hotel?.contactPhone ?? ""} /></Field>
      <Field label="Email"><Input name="contactEmail" type="email" maxLength={255} defaultValue={hotel?.contactEmail ?? ""} /></Field>
    </div>
    <Field label="Mô tả"><Textarea name="description" maxLength={6000} defaultValue={hotel?.description ?? ""} /></Field>
    <PicturesAndAmenities amenities={amenities} images={hotel?.imageUrls} selected={hotel?.amenityCodes} />
  </OperationForm>;
}

export function RoomTypeForm({ hotelId, roomType, amenities }: { hotelId: number; roomType?: ManagedRoomType; amenities: Amenity[] }) {
  return <OperationForm action={saveVendor.bind(null, "room-type", { hotel: hotelId, type: roomType?.id })} label={roomType ? "Lưu loại phòng" : "Thêm loại phòng"}>
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="Tên loại phòng"><Input name="name" required maxLength={150} defaultValue={roomType?.name} /></Field>
      <Field label="Giá mỗi đêm (VND)"><Input name="basePrice" type="number" min={1} max={9999999999} step=".01" required defaultValue={roomType?.basePrice} /></Field>
      <Field label="Người lớn tối đa"><Input name="maxAdults" type="number" min={1} max={30} defaultValue={roomType?.maxAdults ?? 2} required /></Field>
      <Field label="Trẻ em tối đa"><Input name="maxChildren" type="number" min={0} max={20} defaultValue={roomType?.maxChildren ?? 0} required /></Field>
      <SelectField label="Loại giường" name="bedType" options={beds} value={roomType?.bedType} />
      <Field label="Số giường"><Input name="bedCount" type="number" min={1} max={20} defaultValue={roomType?.bedCount ?? 1} required /></Field>
    </div>
    <Field label="Mô tả"><Textarea name="description" maxLength={5000} defaultValue={roomType?.description ?? ""} /></Field>
    <PicturesAndAmenities amenities={amenities} images={roomType?.imageUrls} selected={roomType?.amenityCodes} />
    <label className="flex items-center gap-2 text-sm"><input name="active" type="checkbox" defaultChecked={roomType?.active ?? true} /> Mở bán</label>
  </OperationForm>;
}

export function RoomForm({ hotelId, room, roomTypes }: { hotelId: number; room?: ManagedRoom; roomTypes: ManagedRoomType[] }) {
  return <OperationForm action={saveVendor.bind(null, "room", { hotel: hotelId, type: room?.roomTypeId, room: room?.id })}
    label={room ? "Lưu phòng" : "Thêm phòng"}>
    <div className="grid gap-3 md:grid-cols-2">
      {!room && <SelectField label="Loại phòng" name="typeId" options={Object.fromEntries(roomTypes.map((type) => [type.id, type.name]))} />}
      <Field label="Mã phòng"><Input name="roomNumber" maxLength={20} required defaultValue={room?.roomNumber} /></Field>
      <Field label="Tầng"><Input name="floorNumber" type="number" min={-10} max={300} defaultValue={room?.floorNumber ?? ""} /></Field>
      <SelectField label="Trạng thái" name="status" options={roomStates} value={room?.status} />
    </div>
    <Field label="Ghi chú"><Textarea name="notes" maxLength={500} defaultValue={room?.notes ?? ""} /></Field>
  </OperationForm>;
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="grid min-w-0 gap-1 text-sm font-medium">{label}{children}</label>;
}

export function SelectField({ label, name, options, value }: { label: string; name: string; options: Record<string, string>; value?: string }) {
  return <Field label={label}><select name={name} defaultValue={value} className="min-h-9 rounded-md border bg-white px-2 py-1.5">
    {Object.entries(options).map(([id, option]) => <option key={id} value={id}>{option}</option>)}
  </select></Field>;
}

function PicturesAndAmenities({ amenities, images = [], selected = [] }: { amenities: Amenity[]; images?: string[]; selected?: string[] }) {
  return <>
    <Field label="Ảnh từ images.unsplash.com (mỗi URL HTTPS một dòng)"><Textarea name="imageUrls" defaultValue={images.join("\n")} rows={3} /></Field>
    <fieldset className="grid gap-2 border-t pt-3">
      <legend className="pr-2 text-sm font-semibold">Tiện ích</legend>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{amenities.map((amenity) =>
        <label key={amenity.code} className="flex gap-2 text-sm"><input type="checkbox" name="amenities" value={amenity.code} defaultChecked={selected.includes(amenity.code)} />{amenity.name}</label>,
      )}</div>
    </fieldset>
  </>;
}
