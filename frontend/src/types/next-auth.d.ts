import type { DefaultSession } from "next-auth";
import type { AppRole } from "@/lib/auth/roles";

declare module "next-auth" {
  interface Session {
    accessToken?: string;
    error?: "RefreshAccessTokenError";
    user: DefaultSession["user"] & {
      id?: string;
      roles: AppRole[];
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    idToken?: string;
    /** Thời điểm hết hạn access token (epoch giây). */
    expiresAt?: number;
    roles?: AppRole[];
    error?: "RefreshAccessTokenError";
  }
}
