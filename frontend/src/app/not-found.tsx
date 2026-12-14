import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 pt-40 pb-10 text-center">
      <p className="text-7xl font-extrabold text-brand-600">404</p>
      <h1 className="mt-4 text-2xl font-bold text-zinc-950">Không tìm thấy trang bạn cần</h1>
      <p className="mt-2 text-zinc-500">Trang có thể đã bị xóa hoặc đường dẫn không chính xác.</p>
      <Button asChild className="mt-8 rounded-full bg-brand-600 hover:bg-brand-700">
        <Link href="/">Về trang chủ</Link>
      </Button>
    </div>
  );
}
