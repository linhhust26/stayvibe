"use client";

import { useCallback, useState } from "react";
import { signOut } from "next-auth/react";

/** Đăng xuất cả phiên Next.js lẫn phiên SSO trên Keycloak. */
export function useFederatedSignOut() {
  const [isSigningOut, setIsSigningOut] = useState(false);

  const federatedSignOut = useCallback(async () => {
    setIsSigningOut(true);
    try {
      const response = await fetch("/api/auth/federated-logout", { cache: "no-store" });
      const { url } = (await response.json()) as { url: string };
      await signOut({ redirect: false });
      window.location.href = url;
    } catch {
      await signOut({ callbackUrl: "/" });
    }
  }, []);

  return { federatedSignOut, isSigningOut };
}
