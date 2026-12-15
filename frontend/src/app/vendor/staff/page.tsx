import { saveVendor } from "@/app/management-actions";
import { OperationForm } from "@/components/management/form";
import { SelectField } from "@/components/management/property-forms";
import { Empty, Panel } from "@/components/management/workspace";
import { getVendorHotels, getVendorStaff } from "@/lib/api/management-api";
import { requireManagementRole } from "@/lib/auth/management";

export default async function VendorStaffPage() {
  const { accessToken } = await requireManagementRole("VENDOR");
  const [staff, hotels] = await Promise.all([getVendorStaff(accessToken), getVendorHotels(accessToken)]);
  const branches = Object.fromEntries(hotels.map((hotel) => [hotel.id, hotel.name]));
  return <>
    <h1 className="text-3xl font-bold">Nhân viên chi nhánh</h1>
    <Panel title="Phân công và quyền vận hành">
      {staff.length === 0 ? <Empty>Quản trị viên cần liên kết nhân viên với cơ sở của bạn trước khi phân công.</Empty> :
        <ul className="grid gap-4">{staff.map((user) => <li className="grid gap-3 rounded-xl border p-4 md:grid-cols-2" key={user.id}>
          <div className="min-w-0">
            <p className="break-words font-semibold">{user.fullName}</p>
            <p className="break-words text-sm text-zinc-600">{user.email}</p>
            <p className="text-sm text-zinc-600">{user.assignedHotelName} · {!user.staffOperationsEnabled ? "Tạm khóa" : "Đang hoạt động"}</p>
          </div>
          <div className="grid gap-2">
            <OperationForm action={saveVendor.bind(null, "assignment", { user: user.id })} label="Cập nhật phân công">
              <SelectField label="Chi nhánh" name="hotelId" options={branches} value={String(user.assignedHotelId)} />
            </OperationForm>
            <OperationForm action={saveVendor.bind(null, "staff-status", { user: user.id })}
              label={!user.staffOperationsEnabled ? "Mở quyền vận hành" : "Tạm khóa quyền vận hành"}
              confirmText="Cập nhật quyền vận hành của nhân viên này?">
              <input type="hidden" name="enabled" value={String(!user.staffOperationsEnabled)} />
            </OperationForm>
          </div>
        </li>)}</ul>}
    </Panel>
  </>;
}
