/**
 * 4 realm role của Keycloak (realm "stayvibe"). Backend Spring Security nhìn thấy chúng dưới dạng
 * ROLE_CUSTOMER / ROLE_VENDOR / ROLE_STAFF / ROLE_ADMIN.
 */
export const APP_ROLES = ["CUSTOMER", "VENDOR", "STAFF", "ADMIN"] as const;
export type AppRole = (typeof APP_ROLES)[number];

/** Nhóm được vào trang Vận hành / Lễ tân. */
export const BACK_OFFICE_ROLES: readonly AppRole[] = ["STAFF", "VENDOR", "ADMIN"];

export const ROLE_LABELS: Record<AppRole, string> = {
  CUSTOMER: "Khách hàng",
  VENDOR: "Chủ khách sạn",
  STAFF: "Lễ tân / Vận hành",
  ADMIN: "Quản trị viên",
};

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && (APP_ROLES as readonly string[]).includes(value);
}

export function hasAnyRole(roles: readonly string[] | undefined, required: readonly AppRole[]): boolean {
  return Boolean(roles?.some((role) => (required as readonly string[]).includes(role)));
}
