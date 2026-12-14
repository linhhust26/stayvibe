import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { SiteNavbar } from "@/components/layout/site-navbar";
import { SiteFooter } from "@/components/layout/site-footer";
import { AuthSessionProvider } from "@/components/auth/auth-session-provider";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "StayVibe – Đặt phòng khách sạn, resort & homestay",
    template: "%s | StayVibe",
  },
  description:
    "StayVibe – sàn đặt phòng và quản lý chuỗi khách sạn đa chi nhánh. Tìm chỗ nghỉ ưng ý với giá tốt nhất trên khắp Việt Nam.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className={`${beVietnamPro.variable} font-sans antialiased`}>
        <AuthSessionProvider>
          <SiteNavbar />
          <main className="min-h-screen">{children}</main>
          <SiteFooter />
        </AuthSessionProvider>
      </body>
    </html>
  );
}
