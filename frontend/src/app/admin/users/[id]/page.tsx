import Link from "next/link";
import { notFound } from "next/navigation";
import { saveAdmin } from "@/app/management-actions";
import { OperationForm } from "@/components/management/form";
import { SelectField } from "@/components/management/property-forms";
import { Empty, Panel } from "@/components/management/workspace";
import { getAdminBranches, getAdminUser } from "@/lib/api/management-api";
import { requireManagementRole } from "@/lib/auth/management";
import { ROLE_LABELS } from "@/lib/auth/roles";

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = Number(id);
  if (!Number.isSafeInteger(userId) || userId < 1) notFound();
  const { accessToken, profile } = await requireManagementRole("ADMIN");
  const [user, branches] = await Promise.all([getAdminUser(userId, accessToken), getAdminBranches(accessToken)]);
  return <>
    <Link href="/admin/users" className="text-brand-700 underline">Danh sách người dùng</Link>
    <h1 className="break-words text-3xl font-bold">{user.fullName}</h1>
    <Panel title="Hồ sơ tài khoản">
      <p className="break-words text-sm">{user.email} · {ROLE_LABELS[user.role]} · {user.status}</p>
      <p className="mt-2 text-sm text-zinc-600">{user.linked ? "Đã liên kết với Keycloak" : "Chưa liên kết Keycloak"}</p>
    </Panel>
    {user.role === "STAFF" && <Panel title="Phân công">
      <OperationForm action={saveAdmin.bind(null, "assignment", userId)} label="Cập nhật chi nhánh">
        <SelectField label="Chi nhánh" name="hotelId" value={String(user.assignedHotelId ?? 0)}
          options={{ "0": "Chưa phân công", ...Object.fromEntries(branches.map((hotel) => [hotel.id, hotel.name])) }} />
      </OperationForm>
    </Panel>}
    {user.id === profile.id ? <Empty>Bạn đang xem tài khoản quản trị của mình.</Empty> : user.linked && user.status !== "DELETED" &&
      <Panel title="Quyền và trạng thái Keycloak">
        <div className="grid gap-4 md:grid-cols-2">
          <OperationForm action={saveAdmin.bind(null, "role", userId)} label="Đổi vai trò" confirmText="Đổi vai trò và thu hồi phiên truy cập hiện tại?">
            <SelectField label="Vai trò" name="role" options={ROLE_LABELS} value={user.role} />
          </OperationForm>
          <OperationForm action={saveAdmin.bind(null, "account-status", userId)}
            label={user.status === "SUSPENDED" ? "Kích hoạt tài khoản" : "Vô hiệu hóa tài khoản"} confirmText="Xác nhận cập nhật tài khoản?">
            <input type="hidden" name="enabled" value={String(user.status === "SUSPENDED")} />
          </OperationForm>
        </div>
      </Panel>}
  </>;
}
