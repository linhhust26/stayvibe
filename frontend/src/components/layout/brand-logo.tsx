import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  tone?: "light" | "dark";
  className?: string;
}

export function BrandLogo({ tone = "dark", className }: BrandLogoProps) {
  return (
    <Link href="/" className={cn("group flex items-center gap-2", className)} aria-label="StayVibe – Trang chủ">
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 text-lg font-bold text-white shadow-lg shadow-brand-600/30 transition-transform duration-300 group-hover:rotate-6">
        S
      </span>
      <span
        className={cn(
          "text-xl font-bold tracking-tight transition-colors",
          tone === "light" ? "text-white" : "text-ink",
        )}
      >
        Stay<span className={tone === "light" ? "text-brand-100" : "text-brand-600"}>Vibe</span>
      </span>
    </Link>
  );
}
