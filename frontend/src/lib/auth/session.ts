import "server-only";

import { getServerSession } from "next-auth";
import { authOptions } from "./auth-options";

export function getAuthSession() {
  return getServerSession(authOptions);
}

/** Access token Keycloak hợp lệ của người dùng hiện tại, hoặc undefined nếu chưa đăng nhập / phiên đã hết. */
export async function getAccessToken(): Promise<string | undefined> {
  const session = await getAuthSession();
  return session?.error ? undefined : session?.accessToken;
}
