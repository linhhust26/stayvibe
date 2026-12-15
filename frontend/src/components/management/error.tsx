"use client";

import { Button } from "@/components/ui/button";

export default function ManagementError({ reset }: { reset: () => void }) {
  return <section className="mx-auto max-w-xl rounded-xl border bg-white p-5" role="alert">
    <h2 className="text-xl font-semibold">Không thể tải dữ liệu vận hành</h2>
    <p className="mt-1 text-zinc-600">Kiểm tra kết nối hoặc đăng nhập lại rồi thử tải trang.</p>
    <Button className="mt-4" onClick={reset}>Thử lại</Button>
  </section>;
}
