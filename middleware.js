import { NextResponse } from "next/server";

/**
 * Admins live in their dashboard: "/" redirects them to /overview
 * (their home), and every customer/product page redirects an admin
 * straight to /overview — no /dashboard detour. Old /dashboard/admin
 * links also land on /overview. UX routing only (role cookie synced
 * at login); the APIs still enforce the real JWT server-side.
 */
const CUSTOMER_PAGE = /^\/(mandis|restaurants|offers|partner|checkout|orders)(\/|$)/;

export function middleware(req) {
  const role = (req.cookies.get("hm-user-role")?.value || "").trim().toLowerCase();
  if (role !== "admin") return NextResponse.next();

  const { pathname } = req.nextUrl;
  const toHome = () => {
    const url = req.nextUrl.clone();
    url.pathname = "/overview";
    url.search = "";
    return NextResponse.redirect(url);
  };

  if (pathname.startsWith("/dashboard/admin")) return toHome();
  if (pathname === "/") return toHome();
  if (CUSTOMER_PAGE.test(pathname)) return toHome();
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|images|icon.svg|.*\\..*).*)"],
};
