import { withAuth } from "next-auth/middleware";

/**
 * Chặn ở edge các trang cần đăng nhập. Chưa đăng nhập (hoặc phiên Keycloak đã hết) -> chuyển tới /login,
 * sau khi đăng nhập SSO quay lại đúng trang cũ (callbackUrl). Phân quyền theo role chi tiết làm ở từng trang
 * và – quan trọng nhất – ở backend Spring Security.
 */
export default withAuth({
  pages: { signIn: "/login" },
  callbacks: {
    authorized: ({ token }) => Boolean(token) && token?.error !== "RefreshAccessTokenError",
  },
});

export const config = {
  matcher: ["/checkout/:path*", "/bookings/:path*", "/staff/:path*", "/vendor/:path*", "/admin/:path*"],
};
