"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import { IconBag, IconHome, IconShield, IconStore, IconTag, IconUser, IconBike, IconUtensils } from "@/components/ui/icons";

const NAV = [
  { href: "/overview", label: "Overview", Icon: IconHome },
  { href: "/admin/applications", label: "Restaurant requests", Icon: IconUtensils, badgeKey: "applications" },
  { href: "/admin/delivery-requests", label: "Delivery requests", Icon: IconBike, badgeKey: "deliveryApplications" },
  { href: "/admin/restaurants", label: "Restaurants", Icon: IconStore },
  { href: "/admin/complaints", label: "User complaints", Icon: IconShield, badgeKey: "complaints" },
  { href: "/admin/users", label: "Users & roles", Icon: IconUser },
  { href: "/admin/coupons", label: "Coupons", Icon: IconTag },
  { href: "/admin/banners", label: "Home banners", Icon: IconStore },
  { href: "/admin/commission", label: "Commission", Icon: IconTag },
  { href: "/admin/orders", label: "All orders", Icon: IconBag },
];

/**
 * Admin shell — slim, theme-token based sidebar (light theme = light
 * sidebar, dark theme = dark sidebar; nothing hard-coded). No brand
 * block and no duplicate user card: just the section links with soft
 * accent highlighting. Used by /admin/* pages.
 */
export default function AdminShell({ children }) {
  const { user } = useAuth();
  const pathname = usePathname() || "/";
  const [badges, setBadges] = useState({ applications: 0, deliveryApplications: 0, complaints: 0 });

  // One lightweight counts request when the shell mounts — NOT on every
  // navigation, and never full lists just to count pending items.
  useEffect(() => {
    if (user?.role !== "admin") return;
    let cancelled = false;
    (async () => {
      try {
        const data = await apiFetch("/api/admin/badges");
        if (!cancelled && data.badges) setBadges(data.badges);
      } catch { /* badges are best-effort */ }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role]);

  const isActive = (href) => (href === "/overview" ? pathname === "/overview" : pathname.startsWith(href));

  const badge = (key) =>
    key && badges[key] > 0 ? (
      <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-flame px-1 text-[10px] font-extrabold text-white">
        {badges[key]}
      </span>
    ) : null;

  const linkCls = (active) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors ${
      active
        ? "bg-accent/10 font-extrabold text-accent"
        : "font-semibold text-soft hover:bg-accent/5 hover:text-ink"
    }`;

  const sidebarLink = (item) => (
    <Link
      key={item.href}
      href={item.href}
      aria-current={isActive(item.href) ? "page" : undefined}
      className={linkCls(isActive(item.href))}
    >
      <item.Icon width={16} height={16} />
      <span>{item.label}</span>
      {badge(item.badgeKey)}
    </Link>
  );

  return (
    <section className="shell pb-10 pt-[84px] sm:pt-[88px]">
      {/* mobile section tabs */}
      <nav aria-label="Admin sections" className="no-scrollbar -mx-5 mt-5 flex gap-1 overflow-x-auto border-y border-ink/10 bg-card px-4 py-2.5 sm:mx-0 sm:rounded-2xl sm:border lg:hidden">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold transition-colors ${
              isActive(item.href) ? "bg-accent/10 text-accent" : "text-soft hover:bg-accent/5 hover:text-ink"
            }`}
          >
            <item.Icon width={15} height={15} />
            {item.label}
            {badge(item.badgeKey)}
          </Link>
        ))}
      </nav>

      <div className="mt-6 flex items-start gap-6">
        <aside className="sticky top-28 hidden w-56 shrink-0 rounded-[20px] border border-ink/10 bg-card p-2.5 text-ink lg:block">
          <nav aria-label="Admin sections" className="space-y-0.5">
            {NAV.map(sidebarLink)}
          </nav>
          <div className="mt-2.5 border-t border-ink/10 px-3 pb-1.5 pt-3">
            <p className="truncate text-[13px] font-bold">{user?.name}</p>
            <p className="truncate text-[11px] font-semibold text-soft">{user?.email}</p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </section>
  );
}
