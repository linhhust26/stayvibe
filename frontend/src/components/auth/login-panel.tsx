"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { CircleAlert, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

const ERROR_MESSAGES: Record<string, string> = {
  OAuthSignin:
    "Không kết nối được máy chủ đăng nhập Keycloak. Kiểm tra Keycloak đã chạy (http://localhost:8180) và KEYCLOAK_ISSUER trong frontend/.env.local, rồi khởi động lại npm run dev.",
  OAuthCallback: "Phản hồi đăng nhập không hợp lệ, vui lòng thử lại.",
  SessionRequired: "Vui lòng đăng nhập để tiếp tục.",
};

/**
 * Không có form mật khẩu ở StayVibe: người dùng được chuyển sang trang đăng nhập tập trung của Keycloak (SSO).
 * Tự động chuyển hướng, trừ khi vừa quay về kèm lỗi.
 */
export function LoginPanel() {
  const searchParameters = useSearchParams();
  const callbackUrl = searchParameters.get("callbackUrl") ?? "/";
  const error = searchParameters.get("error");
  const hasRedirected = useRef(false);

  useEffect(() => {
    if (!error && !hasRedirected.current) {
      hasRedirected.current = true;
      void signIn("keycloak", { callbackUrl });
    }
  }, [callbackUrl, error]);

  return (
    <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl ring-1 ring-zinc-200">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
        <ShieldCheck className="size-7" />
      </span>
      <h1 className="mt-5 text-2xl font-bold text-zinc-950">Đăng nhập StayVibe</h1>

      {error ? (
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-rose-50 p-3 text-left text-sm text-rose-700">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          {ERROR_MESSAGES[error] ?? "Đăng nhập không thành công, vui lòng thử lại."}
        </p>
      ) : (
        <p className="mt-2 flex items-center justify-center gap-2 text-sm text-zinc-500">
          <Loader2 className="size-4 animate-spin" /> Đang chuyển tới cổng đăng nhập một lần (SSO)…
        </p>
      )}

      <Button
        onClick={() => signIn("keycloak", { callbackUrl })}
        className="mt-6 h-11 w-full rounded-full bg-brand-600 font-semibold hover:bg-brand-700"
      >
        <KeyRound className="size-4" /> Tiếp tục với StayVibe SSO
      </Button>
      <p className="mt-4 text-xs text-zinc-400">Xác thực bởi Keycloak · OpenID Connect</p>
    </div>
  );
}
