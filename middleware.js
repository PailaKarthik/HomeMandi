import { NextResponse } from "next/server";

/**
 * Admins live in their dashboard — it is their home page.
 * Any customer/product page (home, mandis, restaurants, offers,
 * partner, checkout, orders) redirects an admin cookie straight to
 * /dashboard/admin. This is UX routing only (reads the role cookie
 * synced at login); the APIs still enforce the real JWT server-side.
 */
const CUSTOMER_PAGE = /^\/(mandis|restaurants|offers|partner|checkout|orders)(\/|$)/;

export function middleware(req) {
  const role = req.cookies.get("hm-user-role")?.value;
  if (role !== "admin") return NextResponse.next();

  const { pathname } = req.nextUrl;
  if (pathname !== "/" && !CUSTOMER_PAGE.test(pathname)) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/dashboard/admin";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|images|icon.svg|.*\\..*).*)"],
};
