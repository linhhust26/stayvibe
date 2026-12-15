import { ManagementWorkspace } from "@/components/management/workspace";
import { requireManagementRole } from "@/lib/auth/management";

export const metadata = { title: "Vận hành khách sạn", robots: { index: false } };

export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  await requireManagementRole("VENDOR");
  return <ManagementWorkspace title="Quản lý khách sạn" links={[
    { href: "/vendor", label: "Tổng quan" }, { href: "/vendor/hotels", label: "Cơ sở lưu trú" },
    { href: "/vendor/staff", label: "Nhân viên" }, { href: "/staff/bookings", label: "Đơn đặt phòng" },
  ]}>{children}</ManagementWorkspace>;
}
