"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import BackButton from "@/components/ui/BackButton";
import { LogoMark, IconBag, IconHome, IconStore, IconTag, IconUser, IconUtensils } from "@/components/ui/icons";

const NAV = [
  { href: "/", label: "Overview", Icon: IconHome },
  { href: "/admin/applications", label: "Partner requests", Icon: IconUtensils, badgeKey: "applications" },
  { href: "/admin/restaurants", label: "Restaurants", Icon: IconStore, badgeKey: "restaurants" },
  { href: "/admin/users", label: "Users & roles", Icon: IconUser },
  { href: "/admin/coupons", label: "Coupons", Icon: IconTag },
  { href: "/admin/banners", label: "Home banners", Icon: IconStore },
  { href: "/admin/orders", label: "All orders", Icon: IconBag },
];

/**
 * Admin shell — theme-token based (light theme = light sidebar, dark
 * theme = dark sidebar; nothing hard-coded). Used by /admin/* pages
 * and by the root page when an admin is signed in: for admins, "/"
 * itself is the dashboard.
 */
export default function AdminShell({ children }) {
  const { user } = useAuth();
  const pathname = usePathname() || "/";
  const [badges, setBadges] = useState({ applications: 0, restaurants: 0 });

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
          restaurants: (rests.restaurants || []).filter((r) => r.status === "pending").length,
        });
      } catch { /* badges are best-effort */ }
    })();
    return () => { cancelled = true; };
  }, [user, pathname]);

  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const badge = (key) =>
    key && badges[key] > 0 ? (
      <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-flame px-1 text-[10px] font-extrabold text-white">
        {badges[key]}
      </span>
    ) : null;

  const sidebarLink = (item) => (
    <Link
      key={item.href}
      href={item.href}
      aria-current={isActive(item.href) ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors ${
        isActive(item.href)
          ? "bg-accent text-onaccent shadow-[0_10px_24px_-10px_rgb(var(--accent)/0.8)]"
          : "text-soft hover:bg-accent/10 hover:text-ink"
      }`}
    >
      <item.Icon width={17} height={17} />
      <span>{item.label}</span>
      {badge(item.badgeKey)}
    </Link>
  );

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="flex items-center gap-3">
        <BackButton fallback="/account" />
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Admin dashboard</h1>
        <span className="hidden rounded-full bg-accent/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-accent sm:inline-flex">
          Admin only
        </span>
      </div>

      {/* mobile section tabs */}
      <nav aria-label="Admin sections" className="no-scrollbar -mx-5 mt-5 flex gap-1 overflow-x-auto border-y border-ink/10 bg-card px-4 py-2.5 sm:mx-0 sm:rounded-2xl sm:border lg:hidden">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold transition-colors ${
              isActive(item.href) ? "bg-accent text-onaccent" : "text-soft hover:bg-accent/10 hover:text-ink"
            }`}
          >
            <item.Icon width={15} height={15} />
            {item.label}
            {badge(item.badgeKey)}
          </Link>
        ))}
      </nav>

      <div className="mt-6 flex items-start gap-6">
        <aside className="sticky top-28 hidden w-64 shrink-0 overflow-hidden rounded-[24px] border border-ink/10 bg-card text-ink shadow-soft lg:block">
          <div className="flex items-center gap-3 border-b border-ink/10 px-5 py-5">
            <LogoMark size={38} />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold">Home Mandi</p>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">Admin console</p>
            </div>
          </div>
          <nav aria-label="Admin sections" className="space-y-1 p-3">
            {NAV.map(sidebarLink)}
          </nav>
          <div className="flex items-center gap-3 border-t border-ink/10 px-5 py-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-extrabold text-onaccent" aria-hidden>
              {(user?.name || "A").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{user?.name}</p>
              <p className="truncate text-[11px] font-semibold text-soft">{user?.email}</p>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </section>
  );
}
