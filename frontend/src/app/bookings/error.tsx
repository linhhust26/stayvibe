"use client";

import { Button } from "@/components/ui/button";

export default function BookingError({ reset }: { reset: () => void }) {
  return <section className="mx-auto max-w-xl px-4 pt-28 pb-16">
    <h1 className="text-2xl font-semibold">Không thể tải thông tin đặt phòng</h1>
    <p role="alert" className="mt-2 text-zinc-600">Vui lòng thử lại sau ít phút.</p>
    <Button className="mt-4" onClick={reset}>Thử lại</Button>
  </section>;
}
