"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR, formatDateTime } from "@/lib/domain/format";
import { STATUS_LABEL } from "@/lib/domain/order-status";
import PlateLoader from "@/components/ui/PlateLoader";
import AccessDenied from "@/components/ui/AccessDenied";
import { useRoleGuard } from "@/components/ui/RoleGuard";
import SectionTabs from "@/components/dashboard/SectionTabs";
import EarningsPanel from "@/components/dashboard/EarningsPanel";
import LoadMoreButton from "@/components/ui/LoadMoreButton";

const primaryBtnCls =
  "rounded-full bg-ink px-4 py-2 text-xs font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50";
const btnCls =
  "rounded-full border border-ink/20 px-3.5 py-1.5 text-xs font-bold transition-colors hover:border-accent hover:text-accent disabled:opacity-50";

function StatCard({ label, value, sub }) {
  return (
    <div className="rounded-[18px] border border-ink/10 bg-card p-3.5 sm:p-4">
      <p className="truncate text-xl font-extrabold leading-none tracking-tight sm:text-2xl">{value}</p>
      <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{label}</p>
      {sub && <p className="mt-1 text-[11px] font-semibold text-soft">{sub}</p>}
    </div>
  );
}

function OrderCard({ order, actions }) {
  return (
    <article className="rounded-[18px] border border-ink/10 bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-display font-semibold">{order.publicId}</span>
        <span className="text-xs font-semibold text-soft">{formatDateTime(order.createdAt)}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-soft">
          {order.restaurantName} · {order.city}
        </span>
        <span className="text-sm font-bold">{formatINR(order.total)}</span>
        <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">
          {STATUS_LABEL[order.status] || order.status}
        </span>
      </div>
      <p className="pretty mt-2 text-sm font-medium text-soft">
        {order.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
      </p>
      <p className="mt-1 truncate text-xs font-semibold text-soft">
        Deliver to {order.customerName}{order.customerPhone ? ` · ${order.customerPhone}` : ""} · {order.address}{order.city ? `, ${order.city}` : ""}
      </p>
      <p className="mt-1 text-xs font-semibold text-soft">
        {order.paymentMethod === "cod" ? `Collect ${formatINR(order.total)} cash on delivery` : "Payment already done online"}
      </p>
      {actions && <div className="mt-3.5 flex flex-wrap gap-1.5">{actions}</div>}
    </article>
  );
}

/**
 * Delivery rider dashboard — rendered at "/" for the delivery role
 * and at /dashboard/delivery. No back button: this is their home.
 */
export default function DeliveryDashboard() {
  const { user, ready } = useAuth();
  const guard = useRoleGuard(["delivery"], { nextPath: "/" });
  const router = useRouter();
  const [available, setAvailable] = useState([]);
  const [activeOrders, setActiveOrders] = useState([]);
  const [historyOrders, setHistoryOrders] = useState([]);
  const [historyPagination, setHistoryPagination] = useState(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [loadingMoreHistory, setLoadingMoreHistory] = useState(false);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [section, setSection] = useState("available"); // available | active | history
  const sectionTouched = useRef(false);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login?next=/");
    // wrong role: AccessDenied renders below (no silent bounce)
  }, [ready, user, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [avail, activeRes, historyRes, st] = await Promise.all([
        apiFetch("/api/delivery/available"),
        apiFetch("/api/delivery/mine?group=active"),
        apiFetch("/api/delivery/mine?group=history&page=1&limit=20"),
        apiFetch("/api/delivery/stats"),
      ]);
      setAvailable(avail.orders || []);
      setActiveOrders(activeRes.orders || []);
      setHistoryOrders(historyRes.orders || []);
      setHistoryPagination(historyRes.pagination || null);
      setHistoryPage(1);
      setStats(st.stats || null);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load your deliveries. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMoreHistory = async () => {
    if (!historyPagination?.hasNext || loadingMoreHistory) return;
    setLoadingMoreHistory(true);
    try {
      const data = await apiFetch(`/api/delivery/mine?group=history&page=${historyPage + 1}&limit=20`);
      setHistoryOrders((prev) => [...prev, ...(data.orders || []).filter((o) => !prev.some((x) => x.id === o.id))]);
      setHistoryPagination(data.pagination || null);
      setHistoryPage(historyPage + 1);
    } catch (err) {
      setError(err.message || "Could not load more history.");
    } finally {
      setLoadingMoreHistory(false);
    }
  };

  useEffect(() => {
    if (user?.role === "delivery") load();
  }, [user, load]);

  // Until the rider picks a section manually, open on Active when they
  // already have a delivery underway (also right after accepting one).
  useEffect(() => {
    if (loading || sectionTouched.current) return;
    if (activeOrders.length > 0) setSection("active");
  }, [loading, activeOrders]);

  const act = async (key, fn) => {
    setBusyId(key);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      await load();
    } finally {
      setBusyId(null);
    }
  };

  if (!ready || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-28 w-28" />
      </div>
    );
  }
  if (guard === "denied") return <AccessDenied requiredRole="delivery" />;
  if (loading && !stats && activeOrders.length === 0 && historyOrders.length === 0 && available.length === 0) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-28 w-28" />
      </div>
    );
  }

  const active = activeOrders;
  const history = historyOrders;

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 flex-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Delivery dashboard</h1>
          <button type="button" onClick={load} disabled={loading} className={btnCls}>
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3">
            <p className="min-w-0 flex-1 text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>
            <button type="button" onClick={load} className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-500">
              Try again
            </button>
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Available pickups" value={stats ? stats.available : available.length} sub="Ready orders waiting" />
          <StatCard label="Active deliveries" value={stats ? stats.active : active.length} sub="Assigned to you" />
          <StatCard label="Delivered today" value={stats ? stats.deliveredToday : "—"} sub={stats ? `${stats.delivered7d} in last 7 days` : undefined} />
          <StatCard label="Delivered total" value={stats ? stats.delivered : "—"} sub={stats && stats.avgDeliveryMins ? `Avg ${stats.avgDeliveryMins} min per delivery` : stats ? `${formatINR(stats.deliveredValue)} order value delivered` : undefined} />
        </div>

        <SectionTabs
          ariaLabel="Delivery dashboard sections"
          value={section}
          onChange={(id) => { sectionTouched.current = true; setSection(id); }}
          tabs={[
            { id: "available", label: "Available", count: stats ? stats.available : available.length },
            { id: "active", label: "Active", count: stats ? stats.active : active.length },
            { id: "history", label: "History", count: historyPagination ? historyPagination.total : history.length },
            { id: "earnings", label: "Earnings" },
          ]}
        />

        {section === "earnings" && <EarningsPanel />}

        {section === "available" && (
          <>
        <div className="mt-2">
          <h2 className="text-lg font-extrabold tracking-tight">Available pickups</h2>
          <p className="text-xs font-semibold text-soft">Ready orders waiting for a rider</p>
        </div>
        <div className="mt-4 space-y-3">
          {available.length === 0 && (
            <p className="rounded-[18px] border border-dashed border-ink/20 bg-card p-6 text-sm font-semibold text-soft">
              Nothing waiting right now. Ready orders from kitchens will appear here.
            </p>
          )}
          {available.map((o) => (
            <OrderCard
              key={o.id}
              order={o}
              actions={
                <button
                  type="button"
                  disabled={busyId === `a-${o.id}`}
                  onClick={() => act(`a-${o.id}`, () => apiFetch(`/api/delivery/orders/${o.id}/accept`, { method: "POST" }))}
                  className={primaryBtnCls}
                >
                  {busyId === `a-${o.id}` ? "Accepting…" : "Accept delivery"}
                </button>
              }
            />
          ))}
        </div>
          </>
        )}

        {section === "active" && (
          <>
        <div className="mt-2">
          <h2 className="text-lg font-extrabold tracking-tight">My active deliveries</h2>
          <p className="text-xs font-semibold text-soft">Assigned to you right now</p>
        </div>
        <div className="mt-4 space-y-3">
          {active.length === 0 && (
            <p className="rounded-[18px] border border-dashed border-ink/20 bg-card p-6 text-sm font-semibold text-soft">
              No active delivery. Accept an order from Available.
            </p>
          )}
          {active.map((o) => (
            <OrderCard
              key={o.id}
              order={o}
              actions={
                o.assignmentStatus === "assigned" ? (
                  <button
                    type="button"
                    disabled={busyId === `p-${o.id}`}
                    onClick={() => act(`p-${o.id}`, () => apiFetch(`/api/delivery/orders/${o.id}`, { method: "PATCH", body: { status: "picked_up" } }))}
                    className={primaryBtnCls}
                  >
                    {busyId === `p-${o.id}` ? "Updating…" : "Mark picked up"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === `d-${o.id}`}
                    onClick={() => act(`d-${o.id}`, () => apiFetch(`/api/delivery/orders/${o.id}`, { method: "PATCH", body: { status: "delivered" } }))}
                    className={primaryBtnCls}
                  >
                    {busyId === `d-${o.id}` ? "Updating…" : "Mark delivered"}
                  </button>
                )
              }
            />
          ))}
        </div>
          </>
        )}

        {section === "history" && (
          <>
        <div className="mt-2">
          <h2 className="text-lg font-extrabold tracking-tight">History</h2>
          <p className="text-xs font-semibold text-soft">Your completed and cancelled deliveries</p>
        </div>
        <div className="mt-4 space-y-3">
          {history.length === 0 && (
            <p className="rounded-[18px] border border-dashed border-ink/20 bg-card p-6 text-sm font-semibold text-soft">
              Completed deliveries will be listed here.
            </p>
          )}
          {history.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>

        <LoadMoreButton hasMore={historyPagination?.hasNext} loading={loadingMoreHistory} onLoad={loadMoreHistory} label="Load more history" />
          </>
        )}
      </div>
    </section>
  );
}
