import { Dashboard } from "@/components/management/dashboard";
import { getPortfolio } from "@/lib/api/management-api";
import { requireManagementRole } from "@/lib/auth/management";

export default async function AdminDashboardPage() {
  const { accessToken } = await requireManagementRole("ADMIN");
  return <><h1 className="text-3xl font-bold">Tổng quan hệ thống</h1><Dashboard metrics={await getPortfolio("admin", accessToken)} /></>;
}
