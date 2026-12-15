import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { PageResponse } from "@/types/hotel";

export function ManagementWorkspace({ title, links, children }: {
  title: string;
  links: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  return <div className="min-h-[75vh] bg-zinc-50 px-4 pt-24 pb-16 sm:px-6">
    <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-[12rem_minmax(0,1fr)]">
      <aside className="self-start rounded-2xl border bg-white p-4 lg:sticky lg:top-24">
        <p className="mb-2 font-semibold text-brand-800">{title}</p>
        <nav aria-label={title} className="flex flex-wrap gap-1 lg:grid">
          {links.map(({ href, label }) => <Link key={href} href={href}
            className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-brand-600">{label}</Link>)}
        </nav>
      </aside>
      <section className="min-w-0 space-y-5">{children}</section>
    </div>
  </div>;
}

export function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="min-w-0 rounded-2xl border bg-white p-4 sm:p-6">
    <h2 className="mb-4 text-lg font-semibold">{title}</h2>{children}
  </section>;
}

export function Pager({ page, href }: {
  page: Pick<PageResponse<unknown>, "page" | "totalPages" | "hasNext">;
  href: (page: number) => string;
}) {
  if (page.totalPages < 2) return null;
  return <nav aria-label="Phân trang" className="mt-4 flex flex-wrap items-center gap-3 text-sm">
    {page.page > 0 && <Button asChild variant="outline"><Link href={href(Math.min(page.page - 1, page.totalPages - 1))}>Trang trước</Link></Button>}
    <span>Trang {Math.min(page.page + 1, page.totalPages)} / {page.totalPages}</span>
    {page.hasNext && <Button asChild variant="outline"><Link href={href(page.page + 1)}>Trang sau</Link></Button>}
  </nav>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed p-5 text-sm text-zinc-600">{children}</p>;
}
