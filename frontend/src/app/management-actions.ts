"use server";

import { revalidatePath } from "next/cache";
import { ApiError, postJson } from "@/lib/api/http-client";
import { getAccessToken } from "@/lib/auth/session";

export interface ManagementResult { ok?: boolean; message: string; errors?: Record<string, string> }
type PropertyAction = "hotel" | "room-type" | "room" | "submit" | "assignment" | "staff-status";
type AdminAction = "moderate" | "assignment" | "account-status" | "role";
type Target = { hotel?: number; type?: number; room?: number; user?: number };

function values(form: FormData) {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const optional = (name: string) => text(name) || null;
  return {
    text, optional,
    number: (name: string) => Number(text(name)),
    amenities: () => form.getAll("amenities").map(String),
    images: () => text("imageUrls").split(/\r?\n/).map((url) => url.trim()).filter(Boolean),
  };
}

const segment = (id?: number) => encodeURIComponent(String(id));

export async function saveVendor(
  kind: PropertyAction, ids: Target, previous: ManagementResult, form: FormData,
): Promise<ManagementResult> {
  void previous;
  const input = values(form);
  const prefix = "/api/v1/vendor";
  const hotelPath = `${prefix}/hotels/${segment(ids.hotel)}`;
  let path: string;
  let body: unknown;
  switch (kind) {
    case "hotel":
      path = ids.hotel === undefined ? `${prefix}/hotels` : hotelPath;
      body = { name: input.text("name"), description: input.optional("description"), propertyType: input.text("propertyType"),
        starRating: input.number("starRating"), addressLine: input.text("addressLine"), district: input.optional("district"),
        city: input.text("city"), contactPhone: input.optional("contactPhone"), contactEmail: input.optional("contactEmail"),
        imageUrls: input.images(), amenityCodes: input.amenities() };
      break;
    case "room-type":
      path = `${hotelPath}/room-types${ids.type === undefined ? "" : `/${segment(ids.type)}`}`;
      body = { name: input.text("name"), description: input.optional("description"), basePrice: input.number("basePrice"),
        maxAdults: input.number("maxAdults"), maxChildren: input.number("maxChildren"), bedType: input.text("bedType"),
        bedCount: input.number("bedCount"), imageUrls: input.images(), amenityCodes: input.amenities(),
        active: form.get("active") === "on" };
      break;
    case "room":
      path = `${hotelPath}/room-types/${segment(ids.type ?? input.number("typeId"))}/rooms${ids.room === undefined ? "" : `/${segment(ids.room)}`}`;
      body = { roomNumber: input.text("roomNumber"), floorNumber: input.optional("floorNumber") === null ? null : input.number("floorNumber"),
        status: input.text("status"), notes: input.optional("notes") };
      break;
    case "submit": path = `${hotelPath}/submit`; break;
    case "assignment": path = `${prefix}/staff/${segment(ids.user)}/assignment?hotelId=${input.number("hotelId")}`; break;
    case "staff-status": path = `${prefix}/staff/${segment(ids.user)}/status?enabled=${input.text("enabled") === "true"}`; break;
  }
  return submit(path, body, "/vendor");
}

export async function saveAdmin(
  kind: AdminAction, id: number, previous: ManagementResult, form: FormData,
): Promise<ManagementResult> {
  void previous;
  const input = values(form);
  const userPath = `/api/v1/admin/users/${segment(id)}`;
  switch (kind) {
    case "moderate": return submit(`/api/v1/admin/hotels/${segment(id)}/moderation`,
      { status: input.text("status"), reason: input.optional("reason") }, "/admin");
    case "assignment": return submit(`${userPath}/assignment`, { hotelId: input.number("hotelId") || null }, "/admin");
    case "account-status": return submit(`${userPath}/status`, { enabled: input.text("enabled") === "true" }, "/admin");
    case "role": return submit(`${userPath}/role`, { role: input.text("role") }, "/admin");
  }
}

async function submit(path: string, body: unknown, section: "/vendor" | "/admin"): Promise<ManagementResult> {
  const token = await getAccessToken();
  if (!token) return { message: "Phiên đã hết. Vui lòng đăng nhập lại." };
  try {
    await postJson(path, body, { accessToken: token });
    revalidatePath(section, "layout");
    revalidatePath("/hotels/[slug]", "page");
    revalidatePath("/search");
    revalidatePath("/");
    return { ok: true, message: "Đã lưu thay đổi." };
  } catch (error) {
    if (error instanceof ApiError) return { message: error.message, errors: error.fieldErrors };
    return { message: "Không thể lưu thay đổi. Vui lòng thử lại." };
  }
}
