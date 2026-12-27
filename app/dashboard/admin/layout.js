"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import PlateLoader from "@/components/ui/PlateLoader";
import AccessDenied from "@/components/ui/AccessDenied";
import BackButton from "@/components/ui/BackButton";
import { IconBag, IconHome, IconStore, IconTag, IconUser, IconUtensils } from "@/components/ui/icons";

const NAV = [
  { href: "/dashboard/admin", label: "Overview", Icon: IconHome },
  { href: "/dashboard/admin/applications", label: "Partner requests", Icon: IconUtensils, badgeKey: "applications" },
  { href: "/dashboard/admin/restaurants", label: "Restaurants", Icon: IconStore, badgeKey: "restaurants" },
  { href: "/dashboard/admin/users", label: "Users & roles", Icon: IconUser },
  { href: "/dashboard/admin/coupons", label: "Coupons", Icon: IconTag },
  { href: "/dashboard/admin/banners", label: "Home banners", Icon: IconStore },
  { href: "/dashboard/admin/orders", label: "All orders", Icon: IconBag },
];

export default function AdminLayout({ children }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const pathname = usePathname() || "/dashboard/admin";
  const [badges, setBadges] = useState({ applications: 0, restaurants: 0 });

  useEffect(() => {
    if (ready && !user) router.replace("/login?next=/dashboard/admin");
  }, [ready, user, router]);

  // Pending-work badges (partner applications + restaurants awaiting review).
  useEffect(() => {
    if (user?.role !== "admin") return;
    let cancelled = false;
    (async () => {
      try {
        const [apps, rests] = await Promise.all([
          apiFetch("/api/admin/applications"),
          apiFetch("/api/admin/restaurants"),
        ]);
        if (cancelled) return;
        setBadges({
          applications: (apps.applications || []).filter((a) => a.status === "pending").length,
          restaurants: (restaurants2(rests)).filter((r) => r.status === "pending").length,
        });
      } catch { /* badges are best-effort */ }
    })();
    return () => { cancelled = true; };
  }, [user, pathname]);

  function restaurants2(data) { return data.restaurants || []; }

  if (!ready || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-24 w-24" />
      </div>
    );
  }
  if (user.role !== "admin") return <AccessDenied requiredRole="admin" />;

  const linkCls = (href) => {
    const active = href === "/dashboard/admin" ? pathname === href : pathname.startsWith(href);
    return `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition-colors ${
      active ? "bg-accent text-onaccent" : "text-soft hover:bg-accent/10 hover:text-ink"
    }`;
  };

  const badge = (key) =>
    key && badges[key] > 0 ? (
      <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-flame px-1 text-[10px] font-extrabold text-white">
        {badges[key]}
      </span>
    ) : null;

  const navList = (mobile) => (
    <>
      {NAV.map(({ href, label, Icon, badgeKey }) => (
        <Link key={href} href={href} className={mobile ? linkCls(href) + " shrink-0" : linkCls(href)} aria-current={pathname === href ? "page" : undefined}>
          <Icon width={17} height={17} />
          <span>{label}</span>
          {badge(badgeKey)}
        </Link>
      ))}
      <Link href="/" className={mobile ? linkCls("/") + " shrink-0" : linkCls("/")}>
        <IconHome width={17} height={17} />
        <span>Back to site</span>
      </Link>
    </>
  );

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="flex items-center gap-3">
        <BackButton fallback="/account" />
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Admin dashboard</h1>
      </div>

      {/* mobile section tabs */}
      <nav aria-label="Admin sections" className="no-scrollbar -mx-5 mt-5 flex gap-1.5 overflow-x-auto px-5 pb-1 lg:hidden">
        {navList(true)}
      </nav>

      <div className="mt-6 flex items-start gap-6">
        <aside className="sticky top-28 hidden w-60 shrink-0 lg:block">
          <nav aria-label="Admin sections" className="space-y-1 rounded-[20px] border border-ink/10 bg-card p-3">
            {navList(false)}
          </nav>
          <p className="mt-3 px-2 text-[11px] font-semibold leading-relaxed text-soft">
            You are signed in as admin. Customers, restaurants and riders each see only their own dashboard.
          </p>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </section>
  );
}
