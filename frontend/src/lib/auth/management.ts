import "server-only";

import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/api/back-office-api";
import type { AppRole } from "./roles";
import { getAuthSession } from "./session";

export const requireManagementRole = cache(async (role: Extract<AppRole, "VENDOR" | "ADMIN">) => {
  const session = await getAuthSession();
  const root = role === "ADMIN" ? "/admin" : "/vendor";
  if (!session?.accessToken || session.error) redirect(`/login?callbackUrl=${root}`);
  if (!session.user.roles.includes(role)) notFound();
  return { accessToken: session.accessToken, profile: await getCurrentUser(session.accessToken) };
});
