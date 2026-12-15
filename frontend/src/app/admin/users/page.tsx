import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, Pager, Panel } from "@/components/management/workspace";
import { getAdminUsers } from "@/lib/api/management-api";
import { requireManagementRole } from "@/lib/auth/management";
import { ROLE_LABELS } from "@/lib/auth/roles";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ role?: string; q?: string; page?: string }> }) {
  const { accessToken } = await requireManagementRole("ADMIN");
  const { role, q, page } = await searchParams;
  const selected = role && Object.hasOwn(ROLE_LABELS, role) ? role : "";
  const params = (target?: string) => new URLSearchParams({ ...(selected && { role: selected }), q: q ?? "", page: target ?? "0" });
  const users = await getAdminUsers(params(page), accessToken);
  return <>
    <h1 className="text-3xl font-bold">Người dùng</h1>
    <form className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm font-medium">Họ tên hoặc email<Input name="q" defaultValue={q} maxLength={100} /></label>
      <label className="grid gap-1 text-sm font-medium">Vai trò<select name="role" defaultValue={selected} className="rounded-md border bg-white p-2">
        <option value="">Tất cả</option>{Object.entries(ROLE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label><Button variant="outline">Tìm</Button>
    </form>
    <Panel title="Tài khoản StayVibe">
      {users.content.length === 0 ? <Empty>Không có tài khoản phù hợp.</Empty> : <ul className="divide-y">{users.content.map((user) =>
        <li key={user.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div className="min-w-0 break-words"><Link href={`/admin/users/${user.id}`} className="font-semibold text-brand-700 underline">{user.fullName}</Link>
            <p className="text-sm text-zinc-600">{user.email} · {ROLE_LABELS[user.role]}</p></div>
          <span className="text-sm">{user.status === "ACTIVE" ? "Hoạt động" : user.status === "SUSPENDED" ? "Tạm khóa" : user.status}</span>
        </li>,
      )}</ul>}
      <Pager page={users} href={(target) => `/admin/users?${params(String(target))}`} />
    </Panel>
  </>;
}
