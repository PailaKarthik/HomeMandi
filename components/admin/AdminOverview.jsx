"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR } from "@/lib/domain/format";
import { ROLE_LABEL, ROLES } from "@/lib/domain/roles";
import { STATUS_LABEL } from "@/lib/domain/order-status";
import PlateLoader from "@/components/ui/PlateLoader";
import { IconBag, IconBike, IconClock, IconShield, IconUser, IconUtensils } from "@/components/ui/icons";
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

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  // Single request: stats includes the pending-request/complaint counts.
  useEffect(() => {
    (async () => {
      try {
        setStats(await apiFetch("/api/admin/stats"));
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
  const pendingApps = stats?.pendingApplications || 0;
  const pendingDelivery = stats?.pendingDeliveryApplications || 0;
  const openComplaints = stats?.openComplaints || 0;
  const orderBars = Object.keys(STATUS_LABEL)
    .map((s) => ({ label: STATUS_LABEL[s], value: stats?.ordersByStatus?.[s] || 0 }))
    .sort((a, b) => b.value - a.value);
  const maxOrders = Math.max(1, ...orderBars.map((b) => b.value));

  const queuePill = (href, count, label) => (
    <Link key={href} href={href} className="rounded-full bg-accent px-4 py-2 text-xs font-extrabold text-onaccent shadow-glow transition-transform hover:scale-[1.03] active:scale-95">
      {count} {label} waiting
    </Link>
  );

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">Overview</h2>
      <AdminError error={error} />

      {(pendingApps > 0 || pendingDelivery > 0 || openComplaints > 0) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {pendingApps > 0 && queuePill("/admin/applications", pendingApps, "restaurant request" + (pendingApps === 1 ? "" : "s"))}
          {pendingDelivery > 0 && queuePill("/admin/delivery-requests", pendingDelivery, "delivery request" + (pendingDelivery === 1 ? "" : "s"))}
          {openComplaints > 0 && queuePill("/admin/complaints", openComplaints, "open complaint" + (openComplaints === 1 ? "" : "s"))}
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        <KpiCard label="Total revenue" value={stats ? formatINR(rev.gross) : "—"} sub="All time, excl. cancelled" />
        <KpiCard label="Orders today" value={stats ? rev.ordersToday ?? 0 : "—"} Icon={IconBag} sub={`${rev.totalOrders ?? 0} orders all time`} href="/admin/orders" />
        <KpiCard label="Revenue today" value={stats ? formatINR(rev.today) : "—"} Icon={IconClock} />
        <KpiCard label="Restaurant requests" value={stats ? pendingApps : "—"} sub="Pending review" Icon={IconUtensils} href="/admin/applications" />
        <KpiCard label="Delivery requests" value={stats ? pendingDelivery : "—"} sub="Pending review" Icon={IconBike} href="/admin/delivery-requests" />
        <KpiCard label="Open complaints" value={stats ? openComplaints : "—"} sub="Need attention" Icon={IconShield} href="/admin/complaints" />
        <KpiCard label="Restaurants live" value={stats ? stats.restaurantsByStatus?.approved || 0 : "—"} href="/admin/applications" />
        <KpiCard label="Total users" value={stats ? Object.values(stats.usersByRole || {}).reduce((a, b) => a + b, 0) : "—"} Icon={IconUser} href="/admin/users" />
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
