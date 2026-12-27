"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR } from "@/lib/domain/format";
import { ROLE_LABEL, ROLES } from "@/lib/domain/roles";
import { STATUS_LABEL } from "@/lib/domain/order-status";
import PlateLoader from "@/components/ui/PlateLoader";
import { AdminError, Breakdown, Stat } from "./ui";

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

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">Overview</h2>
      <AdminError error={error} />

      {(pendingApps > 0 || pendingRestaurants > 0) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {pendingApps > 0 && (
            <Link href="/dashboard/admin/applications" className="rounded-full bg-accent px-4 py-2 text-xs font-extrabold text-onaccent shadow-glow transition-transform hover:scale-[1.03] active:scale-95">
              {pendingApps} partner application{pendingApps === 1 ? "" : "s"} waiting
            </Link>
          )}
          {pendingRestaurants > 0 && (
            <Link href="/dashboard/admin/restaurants" className="rounded-full border border-accent/50 bg-accent/10 px-4 py-2 text-xs font-extrabold text-accent transition-colors hover:bg-accent hover:text-onaccent">
              {pendingRestaurants} restaurant{pendingRestaurants === 1 ? "" : "s"} pending review
            </Link>
          )}
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <Stat label="Total revenue" value={stats ? formatINR(rev.gross) : "—"} />
        <Stat label="Revenue today" value={stats ? formatINR(rev.today) : "—"} />
        <Stat label="Avg order value" value={stats ? formatINR(rev.avgOrderValue) : "—"} />
        <Stat label="Orders (all time)" value={stats ? rev.totalOrders ?? 0 : "—"} />
        <Stat label="Orders today" value={stats ? rev.ordersToday ?? 0 : "—"} />
        <Stat label="Partner applications" value={stats ? pendingApps : "—"} href="/dashboard/admin/applications" />
        <Stat label="Users" value={stats ? Object.values(stats.usersByRole || {}).reduce((a, b) => a + b, 0) : "—"} href="/dashboard/admin/users" />
        <Stat label="Restaurants approved" value={stats ? stats.restaurantsByStatus?.approved || 0 : "—"} href="/dashboard/admin/restaurants" />
        <Stat label="Coupon redemptions" value={stats ? stats.coupons?.redemptions ?? 0 : "—"} href="/dashboard/admin/coupons" />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3 sm:gap-4">
        <Breakdown
          title="Users by role"
          items={ROLES.map((r) => ({ label: ROLE_LABEL[r], value: stats?.usersByRole?.[r] || 0 }))}
        />
        <Breakdown
          title="Restaurants by status"
          items={["approved", "pending", "suspended", "rejected"].map((s) => ({
            label: s[0].toUpperCase() + s.slice(1),
            value: stats?.restaurantsByStatus?.[s] || 0,
          }))}
        />
        <Breakdown
          title="Orders by status"
          items={Object.keys(STATUS_LABEL)
            .filter((s) => s !== "cancelled")
            .map((s) => ({ label: STATUS_LABEL[s], value: stats?.ordersByStatus?.[s] || 0 }))
            .concat([{ label: "Cancelled", value: stats?.ordersByStatus?.cancelled || 0 }])}
        />
      </div>

      <h3 className="mt-8 text-lg font-extrabold tracking-tight">Top restaurants</h3>
      <div className="mt-4 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
        {!stats?.topRestaurants?.length && <p className="p-5 text-sm font-semibold text-soft">No restaurants yet.</p>}
        {stats?.topRestaurants?.map((r, i) => (
          <div key={r.slug} className={`flex items-center gap-3 px-5 py-3.5 ${i > 0 ? "border-t border-ink/10" : ""}`}>
            <span className="font-display text-lg font-semibold italic text-accent">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate text-sm font-bold">{r.name}</span>
            <span className="text-xs font-semibold text-soft">{r.orders} order{r.orders === 1 ? "" : "s"}</span>
            <span className="text-sm font-bold">{formatINR(r.revenue)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
