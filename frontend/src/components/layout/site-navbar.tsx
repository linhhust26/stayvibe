"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Menu } from "lucide-react";
import { UserMenu } from "@/components/auth/user-menu";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";

const NAVIGATION_LINKS = [
  { label: "Khách sạn", href: "/search?propertyTypes=HOTEL" },
  { label: "Khu nghỉ dưỡng", href: "/search?propertyTypes=RESORT" },
  { label: "Biệt thự", href: "/search?propertyTypes=VILLA" },
  { label: "Homestay", href: "/search?propertyTypes=HOMESTAY" },
];

const SCROLL_THRESHOLD_PIXELS = 24;

export function SiteNavbar() {
  const pathname = usePathname();
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setHasScrolled(window.scrollY > SCROLL_THRESHOLD_PIXELS);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Trên trang chủ, navbar trong suốt đè lên hero cho tới khi người dùng cuộn xuống.
  const isTransparent = pathname === "/" && !hasScrolled;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        isTransparent
          ? "bg-transparent"
          : "border-b border-zinc-200/70 bg-white/85 shadow-sm backdrop-blur-xl",
      )}
    >
      <nav className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <BrandLogo tone={isTransparent ? "light" : "dark"} />

        <ul className="hidden items-center gap-1 lg:flex">
          {NAVIGATION_LINKS.map((navigationLink) => (
            <li key={navigationLink.href}>
              <Link
                href={navigationLink.href}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  isTransparent
                    ? "text-white/85 hover:bg-white/10 hover:text-white"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950",
                )}
              >
                {navigationLink.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Link
            href="#partner"
            className={cn(
              "hidden rounded-full px-4 py-2 text-sm font-semibold transition-colors md:inline-flex",
              isTransparent ? "text-white hover:bg-white/10" : "text-zinc-800 hover:bg-zinc-100",
            )}
          >
            Đăng chỗ nghỉ của bạn
          </Link>

          <Button
            variant="ghost"
            size="icon"
            aria-label="Ngôn ngữ và tiền tệ"
            className={cn(
              "hidden rounded-full sm:inline-flex",
              isTransparent && "text-white hover:bg-white/10 hover:text-white",
            )}
          >
            <Globe className="size-4" />
          </Button>

          <UserMenu isTransparent={isTransparent} />

          <MobileNavigation isTransparent={isTransparent} />
        </div>
      </nav>
    </header>
  );
}

function MobileNavigation({ isTransparent }: { isTransparent: boolean }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Mở menu điều hướng"
          className={cn("rounded-full lg:hidden", isTransparent && "text-white hover:bg-white/10 hover:text-white")}
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-80">
        <SheetHeader>
          <SheetTitle className="text-left">Khám phá</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-1 px-4">
          {NAVIGATION_LINKS.map((navigationLink) => (
            <Link
              key={navigationLink.href}
              href={navigationLink.href}
              className="rounded-lg px-3 py-3 text-base font-medium text-zinc-700 hover:bg-zinc-100"
            >
              {navigationLink.label}
            </Link>
          ))}
          <Separator className="my-3" />
          <Link href="#partner" className="rounded-lg px-3 py-3 text-base font-semibold text-brand-700 hover:bg-brand-50">
            Đăng chỗ nghỉ của bạn
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}
