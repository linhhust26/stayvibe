import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildSearchQueryString } from "@/lib/search-parameters";
import type { HotelSearchParameters } from "@/types/hotel";

interface SearchPaginationProps {
  parameters: HotelSearchParameters;
  currentPage: number;
  totalPages: number;
}

const SIBLING_PAGE_COUNT = 1;

/**
 * Trả về danh sách số trang (0-based) cần hiển thị, chèn "ellipsis" ở khoảng bị lược bớt.
 */
function getVisiblePages(currentPage: number, totalPages: number): (number | "ellipsis")[] {
  const visiblePages: (number | "ellipsis")[] = [];
  for (let pageIndex = 0; pageIndex < totalPages; pageIndex++) {
    const isEdgePage = pageIndex === 0 || pageIndex === totalPages - 1;
    const isNearCurrentPage = Math.abs(pageIndex - currentPage) <= SIBLING_PAGE_COUNT;
    if (isEdgePage || isNearCurrentPage) {
      visiblePages.push(pageIndex);
    } else if (visiblePages.at(-1) !== "ellipsis") {
      visiblePages.push("ellipsis");
    }
  }
  return visiblePages;
}

export function SearchPagination({ parameters, currentPage, totalPages }: SearchPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const buildPageHref = (pageIndex: number) =>
    `/search?${buildSearchQueryString({ ...parameters, page: pageIndex === 0 ? undefined : pageIndex })}`;

  const navigationButtonClassName =
    "grid size-10 place-items-center rounded-full border border-zinc-200 bg-white text-zinc-700 transition-colors hover:border-zinc-400";

  return (
    <nav aria-label="Phân trang" className="mt-10 flex items-center justify-center gap-2">
      {currentPage > 0 ? (
        <Link href={buildPageHref(currentPage - 1)} className={navigationButtonClassName} aria-label="Trang trước">
          <ChevronLeft className="size-4" />
        </Link>
      ) : (
        <span className={cn(navigationButtonClassName, "pointer-events-none opacity-40")}>
          <ChevronLeft className="size-4" />
        </span>
      )}

      {getVisiblePages(currentPage, totalPages).map((visiblePage, index) =>
        visiblePage === "ellipsis" ? (
          <span key={`ellipsis-${index}`} className="px-1 text-zinc-400">
            …
          </span>
        ) : (
          <Link
            key={visiblePage}
            href={buildPageHref(visiblePage)}
            aria-current={visiblePage === currentPage ? "page" : undefined}
            className={cn(
              "grid size-10 place-items-center rounded-full text-sm font-semibold transition-colors",
              visiblePage === currentPage ? "bg-zinc-950 text-white" : "text-zinc-700 hover:bg-zinc-100",
            )}
          >
            {visiblePage + 1}
          </Link>
        ),
      )}

      {currentPage < totalPages - 1 ? (
        <Link href={buildPageHref(currentPage + 1)} className={navigationButtonClassName} aria-label="Trang sau">
          <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span className={cn(navigationButtonClassName, "pointer-events-none opacity-40")}>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
