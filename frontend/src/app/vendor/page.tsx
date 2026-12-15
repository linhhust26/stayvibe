import { Dashboard } from "@/components/management/dashboard";
import { getPortfolio } from "@/lib/api/management-api";
import { requireManagementRole } from "@/lib/auth/management";

export default async function VendorPage() {
  const { accessToken } = await requireManagementRole("VENDOR");
  const metrics = await getPortfolio("vendor", accessToken);
  return <><h1 className="text-3xl font-bold">Tổng quan vận hành</h1><Dashboard metrics={metrics} /></>;
}
