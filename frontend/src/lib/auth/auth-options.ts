import "server-only";

import type { NextAuthOptions } from "next-auth";
import type { JWT } from "next-auth/jwt";
import KeycloakProvider from "next-auth/providers/keycloak";
import { isAppRole, type AppRole } from "./roles";

/**
 * NextAuth.js + Keycloak (OIDC Authorization Code Flow + PKCE).
 *
 * - Client "stayvibe-frontend" là confidential client: client secret chỉ nằm ở server Next.js, không lộ ra trình duyệt.
 * - Access token Keycloak (5 phút) được lưu trong cookie phiên NextAuth (JWT mã hóa bằng NEXTAUTH_SECRET, httpOnly),
 *   tự làm mới bằng refresh token trước khi hết hạn, rồi gắn vào header Authorization khi gọi Spring Boot.
 * - SSO: phiên đăng nhập nằm ở Keycloak, nên các ứng dụng khác cùng realm (trang quản trị vendor...) đăng nhập không cần nhập lại.
 */

const REFRESH_MARGIN_SECONDS = 30;
const internalIssuer = process.env.KEYCLOAK_INTERNAL_ISSUER?.replace(/\/$/, "");

function requireEnvironment(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Thiếu biến môi trường ${name} (xem frontend/.env.example)`);
  }
  return value;
}

export function getKeycloakIssuer(): string {
  return requireEnvironment("KEYCLOAK_ISSUER").replace(/\/$/, "");
}

/** Đọc realm role từ payload access token (không cần verify chữ ký: token vừa nhận trực tiếp từ Keycloak qua TLS/back-channel). */
function extractRealmRoles(accessToken: string | undefined): AppRole[] {
  if (!accessToken) {
    return [];
  }
  try {
    const payload = JSON.parse(Buffer.from(accessToken.split(".")[1], "base64url").toString("utf8")) as {
      realm_access?: { roles?: unknown[] };
    };
    return (payload.realm_access?.roles ?? []).filter(isAppRole);
  } catch {
    return [];
  }
}

async function refreshAccessToken(token: JWT): Promise<JWT> {
  try {
    if (!token.refreshToken) {
      throw new Error("Không có refresh token");
    }
    const response = await fetch(`${internalIssuer ?? getKeycloakIssuer()}/protocol/openid-connect/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: requireEnvironment("KEYCLOAK_CLIENT_ID"),
        client_secret: requireEnvironment("KEYCLOAK_CLIENT_SECRET"),
        refresh_token: token.refreshToken,
      }),
      cache: "no-store",
    });
    const refreshed = (await response.json()) as {
      access_token: string;
      expires_in: number;
      refresh_token?: string;
      id_token?: string;
      error?: string;
    };
    if (!response.ok) {
      throw new Error(refreshed.error ?? `HTTP ${response.status}`);
    }
    return {
      ...token,
      accessToken: refreshed.access_token,
      expiresAt: Math.floor(Date.now() / 1000) + refreshed.expires_in,
      refreshToken: refreshed.refresh_token ?? token.refreshToken,
      idToken: refreshed.id_token ?? token.idToken,
      roles: extractRealmRoles(refreshed.access_token),
      error: undefined,
    };
  } catch (error) {
    // Phiên SSO ở Keycloak đã hết (idle timeout, admin thu hồi, đăng xuất ở ứng dụng khác...) -> buộc đăng nhập lại.
    console.warn("Không làm mới được access token Keycloak:", error);
    return { ...token, accessToken: undefined, error: "RefreshAccessTokenError" };
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    KeycloakProvider({
      clientId: process.env.KEYCLOAK_CLIENT_ID ?? "stayvibe-frontend",
      clientSecret: process.env.KEYCLOAK_CLIENT_SECRET ?? "",
      issuer: process.env.KEYCLOAK_ISSUER,
      ...(internalIssuer && { wellKnown: `${internalIssuer}/.well-known/openid-configuration` }),
      checks: ["pkce", "state"],
      authorization: { params: { scope: "openid email profile" } },
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    async jwt({ token, account }) {
      // Lần đăng nhập đầu: NextAuth trao token nhận được từ Keycloak.
      if (account) {
        return {
          ...token,
          accessToken: account.access_token,
          refreshToken: account.refresh_token,
          idToken: account.id_token,
          expiresAt: account.expires_at,
          roles: extractRealmRoles(account.access_token),
          error: undefined,
        };
      }
      if (token.expiresAt && Date.now() < (token.expiresAt - REFRESH_MARGIN_SECONDS) * 1000) {
        return token;
      }
      return refreshAccessToken(token);
    },
    async session({ session, token }) {
      session.user = { ...session.user, id: token.sub, roles: token.roles ?? [] };
      // Access token cần ở trình duyệt cho kết nối WebSocket STOMP (header CONNECT). Refresh/ID token KHÔNG được đưa ra.
      session.accessToken = token.accessToken;
      session.error = token.error;
      return session;
    },
  },
};
