"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR } from "@/lib/domain/format";
import { ROLE_LABEL, ROLES } from "@/lib/domain/roles";
import { STATUS_LABEL } from "@/lib/domain/order-status";
import PlateLoader from "@/components/ui/PlateLoader";
import { IconArrow, IconBag, IconClock, IconStore, IconTag, IconUser, IconUtensils } from "@/components/ui/icons";
import { AdminError } from "./ui";

function KpiCard({ label, value, sub, Icon, href }) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-soft">{label}</p>
        {Icon && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent">
            <Icon width={17} height={17} />
          </span>
        )}
      </div>
      <p className="mt-2 text-[26px] font-extrabold leading-none tracking-tight">{value}</p>
      {sub && <p className="mt-1.5 text-xs font-semibold text-soft">{sub}</p>}
    </>
  );
  const cls = "rounded-[20px] border border-ink/10 bg-card p-5 transition-colors";
  return href ? (
    <Link href={href} className={`${cls} hover:border-accent/50`}>{inner}</Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

const QUICK_ACTIONS = [
  { href: "/dashboard/admin/applications", label: "Review partner requests", desc: "Approve new restaurants" },
  { href: "/dashboard/admin/restaurants", label: "Manage restaurants", desc: "Approve, suspend, reject" },
  { href: "/dashboard/admin/users", label: "Users & roles", desc: "Assign roles, block accounts" },
  { href: "/dashboard/admin/coupons", label: "Create a coupon", desc: "New offer code" },
  { href: "/dashboard/admin/banners", label: "Home banners", desc: "What shows on the home page" },
  { href: "/dashboard/admin/orders", label: "All orders", desc: "Track every order" },
];

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [pendingApps, setPendingApps] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [s, a] = await Promise.all([
          apiFetch("/api/admin/stats"),
          apiFetch("/api/admin/applications"),
        ]);
        setStats(s);
        setPendingApps((a.applications || []).filter((x) => x.status === "pending").length);
      } catch (err) {
        setError(err.message);
      }
    })();
  }, []);

  if (!stats && !error) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <PlateLoader className="h-24 w-24" />
      </div>
    );
  }

  const rev = stats?.revenue || {};
  const pendingRestaurants = stats?.restaurantsByStatus?.pending || 0;
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const orderBars = Object.keys(STATUS_LABEL)
    .map((s) => ({ label: STATUS_LABEL[s], value: stats?.ordersByStatus?.[s] || 0 }))
    .sort((a, b) => b.value - a.value);
  const maxOrders = Math.max(1, ...orderBars.map((b) => b.value));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-2xl font-extrabold tracking-tight">Overview</h2>
        <p className="text-xs font-bold uppercase tracking-wide text-soft">{today}</p>
      </div>
      <AdminError error={error} />

      {(pendingApps > 0 || pendingRestaurants > 0) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {pendingApps > 0 && (
            <Link href="/dashboard/admin/applications" className="rounded-full bg-accent px-4 py-2 text-xs font-extrabold text-onaccent shadow-glow transition-transform hover:scale-[1.03] active:scale-95">
              {pendingApps} partner application{pendingApps === 1 ? "" : "s"} waiting for review
            </Link>
          )}
          {pendingRestaurants > 0 && (
            <Link href="/dashboard/admin/restaurants" className="rounded-full border border-accent/50 bg-accent/10 px-4 py-2 text-xs font-extrabold text-accent transition-colors hover:bg-accent hover:text-onaccent">
              {pendingRestaurants} restaurant{pendingRestaurants === 1 ? "" : "s"} pending review
            </Link>
          )}
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard label="Total revenue" value={stats ? formatINR(rev.gross) : "—"} sub="All time, excl. cancelled" />
        <KpiCard label="Revenue today" value={stats ? formatINR(rev.today) : "—"} Icon={IconClock} />
        <KpiCard label="Avg order value" value={stats ? formatINR(rev.avgOrderValue) : "—"} Icon={IconBag} sub={`${rev.totalOrders ?? 0} orders all time`} />
        <KpiCard label="Orders today" value={stats ? rev.ordersToday ?? 0 : "—"} Icon={IconBag} href="/dashboard/admin/orders" />
        <KpiCard label="Partner applications" value={stats ? pendingApps : "—"} sub="Waiting for review" Icon={IconUtensils} href="/dashboard/admin/applications" />
        <KpiCard label="Restaurants live" value={stats ? stats.restaurantsByStatus?.approved || 0 : "—"} Icon={IconStore} href="/dashboard/admin/restaurants" />
        <KpiCard label="Total users" value={stats ? Object.values(stats.usersByRole || {}).reduce((a, b) => a + b, 0) : "—"} Icon={IconUser} href="/dashboard/admin/users" />
        <KpiCard label="Coupon redemptions" value={stats ? stats.coupons?.redemptions ?? 0 : "—"} Icon={IconTag} sub={`${stats?.coupons?.active ?? 0} active coupons`} href="/dashboard/admin/coupons" />
      </div>

      <h3 className="mt-8 text-base font-extrabold tracking-tight">Quick actions</h3>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {QUICK_ACTIONS.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card px-4 py-3.5 transition-colors hover:border-accent/50"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-extrabold">{a.label}</span>
              <span className="block truncate text-xs font-medium text-soft">{a.desc}</span>
            </span>
            <span className="shrink-0 text-soft transition-all group-hover:translate-x-0.5 group-hover:text-accent">
              <IconArrow width={16} height={16} />
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-4 xl:grid-cols-3">
        <div className="rounded-[20px] border border-ink/10 bg-card p-5 xl:col-span-1">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-soft">Orders by status</p>
          <div className="mt-4 space-y-3">
            {orderBars.map((b) => (
              <div key={b.label}>
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-bold">{b.label}</span>
                  <span className="font-extrabold text-accent">{b.value}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink/8">
                  <div className="h-full rounded-full bg-gradient-to-r from-accent to-flame" style={{ width: `${Math.round((b.value / maxOrders) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 border-t border-ink/10 pt-4 text-[11px] font-extrabold uppercase tracking-[0.14em] text-soft">Users by role</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ROLES.map((r) => (
              <span key={r} className="rounded-full bg-accent/10 px-3 py-1 text-xs font-bold text-accent">
                {ROLE_LABEL[r]}: {stats?.usersByRole?.[r] || 0}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-[20px] border border-ink/10 bg-card p-5 xl:col-span-2">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-soft">Top restaurants</p>
          <div className="mt-2 divide-y divide-ink/10">
            {!stats?.topRestaurants?.length && <p className="py-4 text-sm font-semibold text-soft">No restaurants yet.</p>}
            {stats?.topRestaurants?.map((r, i) => (
              <div key={r.slug} className="flex items-center gap-3 py-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent/12 font-display text-sm font-semibold italic text-accent">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{r.name}</span>
                <span className="text-xs font-semibold text-soft">{r.orders} order{r.orders === 1 ? "" : "s"}</span>
                <span className="text-sm font-extrabold">{formatINR(r.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
