/**
 * Role definitions — the single source of truth for RBAC.
 * Server routes (`lib/server/http.js` requireRole) and pages both read
 * from here; `admin` can never be self-registered, only granted by an admin.
 */
export const ROLES = ["customer", "restaurant", "delivery", "admin"];

/** Roles a visitor may pick at registration (admin excluded on purpose). */
export const REGISTERABLE_ROLES = ["customer", "restaurant", "delivery"];

export const ROLE_LABEL = {
  customer: "Customer",
  restaurant: "Restaurant",
  delivery: "Delivery rider",
  admin: "Admin",
};

/** Where each role lands after login / from the generic /dashboard route. */
export const ROLE_HOME = {
  admin: "/dashboard/admin",
  restaurant: "/dashboard/restaurant",
  delivery: "/dashboard/delivery",
  customer: "/orders",
};

export function roleHome(role) {
  return ROLE_HOME[role] || "/";
}
