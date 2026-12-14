"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyBookingCodeButton({ bookingCode }: { bookingCode: string }) {
  const [hasCopied, setHasCopied] = useState(false);

  async function copyBookingCode() {
    try {
      await navigator.clipboard.writeText(bookingCode);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), 2000);
    } catch {
      // Trình duyệt chặn clipboard (ví dụ trang không chạy HTTPS) – người dùng vẫn có thể bôi đen để sao chép.
    }
  }

  return (
    <button
      type="button"
      onClick={copyBookingCode}
      className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
      aria-label="Sao chép mã đặt phòng"
    >
      {hasCopied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {hasCopied ? "Đã sao chép" : "Sao chép"}
    </button>
  );
}
