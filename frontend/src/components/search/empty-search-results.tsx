import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptySearchResults() {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-zinc-300 bg-white px-6 py-20 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        <SearchX className="size-7" />
      </span>
      <h2 className="mt-5 text-xl font-semibold text-zinc-900">Không tìm thấy chỗ nghỉ phù hợp</h2>
      <p className="mt-2 max-w-md text-sm text-zinc-500">
        Hãy thử nới rộng khoảng giá, bỏ bớt tiện ích hoặc tìm theo một điểm đến khác.
      </p>
      <Button asChild className="mt-6 rounded-full bg-brand-600 hover:bg-brand-700">
        <Link href="/search">Xóa toàn bộ bộ lọc</Link>
      </Button>
    </div>
  );
}
