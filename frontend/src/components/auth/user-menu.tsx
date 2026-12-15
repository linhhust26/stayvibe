"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { BellRing, BookOpen, Building2, Heart, Loader2, LogIn, LogOut, Menu, UserPlus, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BACK_OFFICE_ROLES, hasAnyRole, ROLE_LABELS } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";
import { useFederatedSignOut } from "./use-federated-sign-out";

function initialsOf(name: string | null | undefined): string {
  if (!name) {
    return "";
  }
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2)).toUpperCase();
}

export function UserMenu({ isTransparent }: { isTransparent: boolean }) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { federatedSignOut, isSigningOut } = useFederatedSignOut();
  const isAuthenticated = status === "authenticated" && !session.error;
  const roles = session?.user.roles ?? [];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Menu tài khoản"
          className={cn(
            "flex items-center gap-2.5 rounded-full border py-1.5 pr-1.5 pl-3.5 transition-all hover:shadow-md",
            isTransparent
              ? "border-white/30 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
              : "border-zinc-200 bg-white text-zinc-700",
          )}
        >
          <Menu className="size-4" />
          <span
            className={cn(
              "grid size-8 place-items-center rounded-full text-xs font-bold text-white",
              isAuthenticated ? "bg-brand-600" : "bg-zinc-800",
            )}
          >
            {status === "loading" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : isAuthenticated ? (
              initialsOf(session.user.name) || <UserRound className="size-4" />
            ) : (
              <UserRound className="size-4" />
            )}
          </span>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64 rounded-xl p-2">
        {isAuthenticated ? (
          <>
            <DropdownMenuLabel className="space-y-1.5 font-normal">
              <p className="truncate text-sm font-semibold text-zinc-900">{session.user.name}</p>
              <p className="truncate text-xs text-zinc-500">{session.user.email}</p>
              <div className="flex flex-wrap gap-1">
                {roles.map((role) => (
                  <Badge key={role} variant="secondary" className="rounded-full text-[10px]">
                    {ROLE_LABELS[role]}
                  </Badge>
                ))}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {roles.includes("CUSTOMER") && (
              <DropdownMenuItem asChild className="cursor-pointer rounded-lg py-2.5 font-medium">
                <Link href="/bookings"><BookOpen className="size-4" /> Lịch sử đặt phòng</Link>
              </DropdownMenuItem>
            )}
            {roles.includes("VENDOR") && <DropdownMenuItem asChild><Link href="/vendor">Quản lý khách sạn</Link></DropdownMenuItem>}
            {roles.includes("ADMIN") && <DropdownMenuItem asChild><Link href="/admin">Quản trị hệ thống</Link></DropdownMenuItem>}
            {hasAnyRole(roles, BACK_OFFICE_ROLES) && (
              <DropdownMenuItem asChild className="cursor-pointer rounded-lg py-2.5 font-medium">
                <Link href="/staff/bookings">
                  <BellRing className="size-4" /> Bảng đặt phòng trực tiếp
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className="cursor-pointer rounded-lg py-2.5">
              <Heart className="size-4" /> Danh sách yêu thích
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={isSigningOut}
              onSelect={(event) => {
                event.preventDefault();
                void federatedSignOut();
              }}
              className="cursor-pointer rounded-lg py-2.5 text-rose-600 focus:text-rose-700"
            >
              {isSigningOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />} Đăng xuất
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuLabel className="text-xs font-normal text-zinc-500">Chào mừng đến StayVibe</DropdownMenuLabel>
            <DropdownMenuItem
              onSelect={() => signIn("keycloak", { callbackUrl: pathname })}
              className="cursor-pointer rounded-lg py-2.5 font-semibold"
            >
              <LogIn className="size-4" /> Đăng nhập
            </DropdownMenuItem>
            <DropdownMenuItem
              // prompt=create: mở thẳng trang đăng ký của Keycloak (tài khoản mới nhận role CUSTOMER mặc định).
              onSelect={() => signIn("keycloak", { callbackUrl: pathname }, { prompt: "create" })}
              className="cursor-pointer rounded-lg py-2.5"
            >
              <UserPlus className="size-4" /> Đăng ký
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer rounded-lg py-2.5">
              <Building2 className="size-4" /> Trở thành đối tác
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
