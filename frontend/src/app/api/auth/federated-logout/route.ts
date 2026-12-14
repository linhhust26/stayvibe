import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { getKeycloakIssuer } from "@/lib/auth/auth-options";

/**
 * Đăng xuất SSO: signOut() của NextAuth chỉ xóa cookie phiên của Next.js; phiên ở Keycloak vẫn còn nên lần bấm
 * "Đăng nhập" kế tiếp sẽ vào thẳng không hỏi mật khẩu. Route này trả về URL end-session của Keycloak
 * (kèm id_token_hint) để trình duyệt chuyển tới sau khi xóa cookie cục bộ.
 */
export async function GET(request: NextRequest) {
  const token = await getToken({ req: request });
  const postLogoutRedirectUri = process.env.NEXTAUTH_URL ?? request.nextUrl.origin;
  const logoutUrl = new URL(`${getKeycloakIssuer()}/protocol/openid-connect/logout`);
  logoutUrl.searchParams.set("post_logout_redirect_uri", postLogoutRedirectUri);
  logoutUrl.searchParams.set("client_id", process.env.KEYCLOAK_CLIENT_ID ?? "stayvibe-frontend");
  if (token?.idToken) {
    logoutUrl.searchParams.set("id_token_hint", token.idToken);
  }
  return NextResponse.json({ url: logoutUrl.toString() });
}
