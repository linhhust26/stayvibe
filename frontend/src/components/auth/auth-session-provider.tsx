"use client";

import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";

/**
 * refetchInterval < thời hạn access token (5 phút): định kỳ gọi /api/auth/session để NextAuth làm mới token
 * và ghi lại cookie, giữ cho token gửi lên backend/WebSocket luôn còn hạn.
 */
export function AuthSessionProvider({ children }: { children: ReactNode }) {
  return (
    <SessionProvider refetchInterval={4 * 60} refetchOnWindowFocus>
      {children}
    </SessionProvider>
  );
}
