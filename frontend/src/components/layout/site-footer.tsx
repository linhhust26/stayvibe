import Link from "next/link";
import { Headphones, Mail, Phone, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { BrandLogo } from "./brand-logo";

const FOOTER_COLUMNS = [
  {
    title: "Khám phá",
    links: [
      { label: "Hà Nội", href: "/search?destination=Hà Nội" },
      { label: "TP. Hồ Chí Minh", href: "/search?destination=TP. Hồ Chí Minh" },
      { label: "Đà Nẵng", href: "/search?destination=Đà Nẵng" },
      { label: "Phú Quốc", href: "/search?destination=Phú Quốc" },
      { label: "Đà Lạt", href: "/search?destination=Đà Lạt" },
    ],
  },
  {
    title: "Hỗ trợ",
    links: [
      { label: "Trung tâm trợ giúp", href: "#" },
      { label: "Chính sách hủy phòng", href: "#" },
      { label: "Thanh toán an toàn", href: "#" },
      { label: "Liên hệ", href: "#" },
    ],
  },
  {
    title: "Đối tác",
    links: [
      { label: "Đăng chỗ nghỉ", href: "#partner" },
      { label: "Cổng quản lý chuỗi", href: "#" },
      { label: "Tài nguyên cho chủ nhà", href: "#" },
      { label: "Chương trình liên kết", href: "#" },
    ],
  },
  {
    title: "Về StayVibe",
    links: [
      { label: "Giới thiệu", href: "#" },
      { label: "Tuyển dụng", href: "#" },
      { label: "Điều khoản sử dụng", href: "#" },
      { label: "Chính sách bảo mật", href: "#" },
    ],
  },
];

const SOCIAL_LINKS = ["Facebook", "Instagram", "TikTok", "YouTube"];

export function SiteFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative mt-24 overflow-hidden bg-zinc-950 text-zinc-400">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[48rem] -translate-x-1/2 rounded-full bg-brand-700/20 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-16 pb-10 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-4">
            <BrandLogo tone="light" />
            <p className="max-w-sm text-sm leading-relaxed">
              Sàn đặt phòng và nền tảng quản lý chuỗi khách sạn đa chi nhánh – kết nối du khách với hàng nghìn chỗ nghỉ
              chất lượng trên khắp Việt Nam.
            </p>
            <form className="flex max-w-sm gap-2" aria-label="Đăng ký nhận ưu đãi">
              <Input
                type="email"
                required
                placeholder="Email của bạn"
                className="h-11 rounded-full border-zinc-800 bg-zinc-900 text-white placeholder:text-zinc-500 focus-visible:ring-brand-500"
              />
              <Button type="submit" className="h-11 rounded-full bg-brand-600 px-5 hover:bg-brand-700">
                Đăng ký
              </Button>
            </form>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Phone className="size-4 text-brand-500" /> 1900 1234 (8:00 – 22:00)
              </li>
              <li className="flex items-center gap-2">
                <Mail className="size-4 text-brand-500" /> hotro@stayvibe.vn
              </li>
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {FOOTER_COLUMNS.map((footerColumn) => (
              <div key={footerColumn.title}>
                <h3 className="mb-4 text-sm font-semibold tracking-wide text-white">{footerColumn.title}</h3>
                <ul className="space-y-3 text-sm">
                  {footerColumn.links.map((footerLink) => (
                    <li key={footerLink.label}>
                      <Link href={footerLink.href} className="transition-colors hover:text-white">
                        {footerLink.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 sm:grid-cols-2">
          <div className="flex items-center gap-3 text-sm">
            <ShieldCheck className="size-5 shrink-0 text-brand-500" />
            Thanh toán bảo mật, xác nhận đặt phòng tức thì
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Headphones className="size-5 shrink-0 text-brand-500" />
            Hỗ trợ khách hàng 24/7 bằng tiếng Việt
          </div>
        </div>

        <Separator className="my-8 bg-zinc-800" />

        <div className="flex flex-col items-center justify-between gap-4 text-xs sm:flex-row">
          <p>© {currentYear} StayVibe. Đồ án tốt nghiệp – Bảo lưu mọi quyền.</p>
          <ul className="flex items-center gap-5">
            {SOCIAL_LINKS.map((socialNetwork) => (
              <li key={socialNetwork}>
                <Link href="#" className="transition-colors hover:text-white">
                  {socialNetwork}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
