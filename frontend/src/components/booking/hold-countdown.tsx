"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Hourglass, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Chờ thêm chút sau khi về 0 để worker RabbitMQ kịp chuyển đơn sang EXPIRED rồi mới tải lại trang. */
const REFRESH_DELAY_AFTER_EXPIRY_MILLISECONDS = 3000;

function formatRemaining(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Đếm ngược thời gian giữ chỗ. Đồng hồ chỉ để hiển thị – việc hủy giữ chỗ do backend quyết định
 * (delayed message trên RabbitMQ), nên khi về 0 trang chỉ refresh để đọc trạng thái thật từ server.
 */
export function HoldCountdown({ holdExpiresAt }: { holdExpiresAt: string }) {
  const router = useRouter();
  const expiresAtMilliseconds = Date.parse(holdExpiresAt);
  const [remainingMilliseconds, setRemainingMilliseconds] = useState(() => expiresAtMilliseconds - Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setRemainingMilliseconds(expiresAtMilliseconds - Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [expiresAtMilliseconds]);

  const hasExpired = remainingMilliseconds <= 0;

  useEffect(() => {
    if (!hasExpired) {
      return;
    }
    const timeout = window.setTimeout(() => router.refresh(), REFRESH_DELAY_AFTER_EXPIRY_MILLISECONDS);
    return () => window.clearTimeout(timeout);
  }, [hasExpired, router]);

  const isUrgent = remainingMilliseconds < 3 * 60 * 1000;

  return (
    <div
      role="timer"
      aria-live="polite"
      className={cn(
        "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium ring-1",
        isUrgent ? "bg-rose-50 text-rose-800 ring-rose-200" : "bg-amber-50 text-amber-900 ring-amber-200",
      )}
    >
      {hasExpired ? <Loader2 className="size-5 shrink-0 animate-spin" /> : <Hourglass className="size-5 shrink-0" />}
      {hasExpired ? (
        <span>Đã hết thời gian giữ chỗ – đang cập nhật trạng thái đơn…</span>
      ) : (
        <span>
          Phòng được giữ cho bạn trong{" "}
          <span className="font-mono text-base font-bold tabular-nums">{formatRemaining(remainingMilliseconds)}</span>. Vui
          lòng hoàn tất chuyển khoản trước khi hết giờ.
        </span>
      )}
    </div>
  );
}
