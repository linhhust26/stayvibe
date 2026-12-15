import { ManagementWorkspace } from "@/components/management/workspace";
import { requireManagementRole } from "@/lib/auth/management";

export const metadata = { title: "Quản trị hệ thống", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireManagementRole("ADMIN");
  return <ManagementWorkspace title="Quản trị hệ thống" links={[
    { href: "/admin", label: "Tổng quan" }, { href: "/admin/hotels?status=PENDING_APPROVAL", label: "Kiểm duyệt khách sạn" },
    { href: "/admin/users", label: "Người dùng" }, { href: "/admin/bookings", label: "Đặt phòng" },
  ]}>{children}</ManagementWorkspace>;
}
