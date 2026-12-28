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

/**
 * Where each role lands after login / from the generic /dashboard route.
 * Restaurant owners and delivery riders live at "/" itself — the root
 * page renders their dashboard directly (the /dashboard/<role> URLs are
 * aliases rendering the same dashboard). Admins keep /overview.
 */
export const ROLE_HOME = {
  admin: "/overview",
  restaurant: "/",
  delivery: "/",
  customer: "/orders",
};

export function roleHome(role) {
  return ROLE_HOME[normalizeRole(role)] || "/";
}

/**
 * Canonical role string or null. Roles are compared ONLY through this:
 * a stored/cached role with stray spaces, different case, a legacy
 * value ("owner"), or a missing field must never silently fail a guard
 * for a legitimate user (that produced false "no access" screens).
 */
export function normalizeRole(role) {
  if (typeof role !== "string") return null;
  const r = role.trim().toLowerCase();
  return ROLES.includes(r) ? r : null;
}

/** True when the user's (normalized) role is one of the allowed roles. */
export function hasRole(user, ...roles) {
  const r = normalizeRole(user?.role);
  if (!r) return false;
  return roles.some((allowed) => normalizeRole(allowed) === r);
}

/**
 * Normalize a user/profile object from any source (login response, /me,
 * localStorage cache) into the one shape the UI trusts — or null when
 * the shape is unusable (no id/email, or an unknown role). Callers must
 * treat null as "not signed in", never as a wrong-role user.
 */
export function normalizeUser(user) {
  if (!user || typeof user !== "object") return null;
  const role = normalizeRole(user.role);
  if (!user.id || !user.email || !role) return null;
  return {
    id: String(user.id),
    name: typeof user.name === "string" && user.name.trim() ? user.name.trim() : "Guest",
    email: String(user.email).trim().toLowerCase(),
    phone: typeof user.phone === "string" ? user.phone : "",
    role,
  };
}
