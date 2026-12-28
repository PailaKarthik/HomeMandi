"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR } from "@/lib/domain/format";
import PlateLoader from "@/components/ui/PlateLoader";
import AccessDenied from "@/components/ui/AccessDenied";
import { useRoleGuard } from "@/components/ui/RoleGuard";
import BackButton from "@/components/ui/BackButton";

const primaryBtnCls =
  "rounded-full bg-ink px-4 py-2 text-xs font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50";

function OrderCard({ order, actions }) {
  return (
    <article className="rounded-[18px] border border-ink/10 bg-card p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-display font-semibold">{order.publicId}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-soft">
          {order.restaurantName} · {order.city}
        </span>
        <span className="text-sm font-bold">{formatINR(order.total)}</span>
        <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{order.status}</span>
      </div>
      <p className="pretty mt-2 text-sm font-medium text-soft">
        {order.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
      </p>
      <p className="mt-1 truncate text-xs font-semibold text-soft">
        Deliver to {order.customerName} · {order.address}
      </p>
      {actions && <div className="mt-3.5 flex flex-wrap gap-1.5">{actions}</div>}
    </article>
  );
}

export default function DeliveryDashboard() {
  const { user, ready } = useAuth();
  const guard = useRoleGuard(["delivery"], { nextPath: "/dashboard/delivery" });
  const router = useRouter();
  const [available, setAvailable] = useState([]);
  const [mine, setMine] = useState([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login?next=/dashboard/delivery");
    // wrong role: AccessDenied renders below (no silent bounce)
  }, [ready, user, router]);

  const load = useCallback(async () => {
    try {
      const [avail, my] = await Promise.all([apiFetch("/api/delivery/available"), apiFetch("/api/delivery/mine")]);
      setAvailable(avail.orders || []);
      setMine(my.orders || []);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "delivery") load();
  }, [user, load]);

  const act = async (key, fn) => {
    setBusyId(key);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err.message);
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

  const active = mine.filter((o) => o.assignmentStatus === "assigned" || o.assignmentStatus === "picked_up");
  const history = mine.filter((o) => o.assignmentStatus === "delivered" || o.assignmentStatus === "cancelled");

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3">
          <BackButton fallback="/account" />
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Delivery dashboard</h1>
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Available pickups", available.length],
            ["Active deliveries", active.length],
            ["Delivered by me", history.filter((o) => o.assignmentStatus === "delivered").length],
            ["My orders total", mine.length],
          ].map(([label, value]) => (
            <div key={label} className="rounded-[18px] border border-ink/10 bg-card p-4">
              <p className="text-2xl font-extrabold leading-none tracking-tight">{value}</p>
              <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{label}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-10 text-lg font-extrabold tracking-tight">Available pickups</h2>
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
                  Accept delivery
                </button>
              }
            />
          ))}
        </div>

        <h2 className="mt-10 text-lg font-extrabold tracking-tight">My active deliveries</h2>
        <div className="mt-4 space-y-3">
          {active.length === 0 && (
            <p className="rounded-[18px] border border-dashed border-ink/20 bg-card p-6 text-sm font-semibold text-soft">
              No active delivery. Accept one above to get moving.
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
                    Mark picked up
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === `d-${o.id}`}
                    onClick={() => act(`d-${o.id}`, () => apiFetch(`/api/delivery/orders/${o.id}`, { method: "PATCH", body: { status: "delivered" } }))}
                    className={primaryBtnCls}
                  >
                    Mark delivered
                  </button>
                )
              }
            />
          ))}
        </div>

        <h2 className="mt-10 text-lg font-extrabold tracking-tight">History</h2>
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
      </div>
    </section>
  );
}
