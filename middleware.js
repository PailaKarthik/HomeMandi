import { NextResponse } from "next/server";
import { normalizeRole, roleHome } from "@/lib/domain/roles";

/**
 * Staff live in their dashboards only:
 * - admin: "/" and every customer/product page -> /overview
 * - restaurant owner / delivery rider: "/" IS their dashboard (the root
 *   page renders it), every customer/product page -> "/"
 * Old /dashboard/admin links also land on /overview.
 * UX routing only (role cookie synced at login); the APIs still
 * enforce the real JWT server-side.
 */
const CUSTOMER_PAGE = /^\/(mandis|restaurants|offers|partner|checkout|orders)(\/|$)/;
const STAFF = new Set(["admin", "restaurant", "delivery"]);

export function middleware(req) {
  const role = normalizeRole(req.cookies.get("hm-user-role")?.value);
  if (!role || !STAFF.has(role)) return NextResponse.next();

  const { pathname } = req.nextUrl;
  const to = (path) => {
    const url = req.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    return NextResponse.redirect(url);
  };

  if (role === "admin" && pathname.startsWith("/dashboard/admin")) return to("/overview");
  // Admins never see the customer home; restaurant/delivery DO (it is
  // their dashboard), so only the admin role bounces off "/".
  if (pathname === "/" && role === "admin") return to("/overview");
  if (CUSTOMER_PAGE.test(pathname)) return to(roleHome(role));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|images|icon.svg|.*\\..*).*)"],
};
