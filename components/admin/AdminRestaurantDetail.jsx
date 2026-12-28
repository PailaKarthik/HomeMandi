"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR, formatDateTime } from "@/lib/domain/format";
import { STATUS_LABEL } from "@/lib/domain/order-status";
import PlateLoader from "@/components/ui/PlateLoader";
import BackButton from "@/components/ui/BackButton";
import { IconStar } from "@/components/ui/icons";
import { AdminError, Stat, btnCls, dangerBtnCls, primaryBtnCls } from "./ui";

function Row({ label, children }) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-soft">{label}</dt>
      <dd className="text-right font-bold">{children}</dd>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="mt-6 rounded-[20px] border border-ink/10 bg-card p-5">
      <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-soft">{title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** One restaurant, in full: owner, money, orders, dishes, menu, reviews. */
export default function AdminRestaurantDetail({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await apiFetch(`/api/admin/restaurants/${id}`));
      setError("");
    } catch (err) {
      setError(err.message || "Could not load this restaurant.");
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (status) => {
    setBusy(true);
    try {
      const res = await apiFetch(`/api/admin/restaurants/${id}`, { method: "PATCH", body: { status } });
      setData((d) => (d ? { ...d, restaurant: { ...d.restaurant, ...res.restaurant } } : d));
      setError("");
    } catch (err) {
      setError(err.message || "Could not update this restaurant.");
    } finally {
      setBusy(false);
    }
  };

  if (!data && !error) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <PlateLoader className="h-24 w-24" />
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <div className="flex items-center gap-3">
          <BackButton fallback="/admin/restaurants" />
          <h2 className="text-2xl font-extrabold tracking-tight">Restaurant details</h2>
        </div>
        <AdminError error={error} />
        <button type="button" onClick={load} className={btnCls}>Try again</button>
      </div>
    );
  }

  const r = data.restaurant;
  const a = data.analytics;
  const statusBars = Object.keys(STATUS_LABEL)
    .map((s) => ({ label: STATUS_LABEL[s], value: data.ordersByStatus?.[s] || 0 }))
    .sort((x, y) => y.value - x.value);
  const maxOrders = Math.max(1, ...statusBars.map((b) => b.value));

  return (
    <div>
      <div className="flex items-center gap-3">
        <BackButton fallback="/admin/restaurants" />
        <h2 className="min-w-0 flex-1 truncate text-2xl font-extrabold tracking-tight">{r.name}</h2>
        <span className="shrink-0 rounded-full bg-accent/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{r.status}</span>
      </div>
      <AdminError error={error} />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {r.status !== "approved" && (
          <button type="button" disabled={busy} onClick={() => setStatus("approved")} className={primaryBtnCls}>Approve / go live</button>
        )}
        {r.status === "approved" && (
          <button type="button" disabled={busy} onClick={() => setStatus("suspended")} className={btnCls}>Suspend</button>
        )}
        {r.status !== "rejected" && (
          <button type="button" disabled={busy} onClick={() => setStatus("rejected")} className={dangerBtnCls}>Reject</button>
        )}
        {r.slug && (
          <Link href={`/restaurants/${r.slug}`} className={btnCls}>View customer page</Link>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total revenue" value={formatINR(a.revenue)} />
        <Stat label="Revenue today" value={formatINR(a.revenueToday)} />
        <Stat label="Revenue · 7 days" value={formatINR(a.revenue7d)} />
        <Stat label="Revenue · 30 days" value={formatINR(a.revenue30d)} />
        <Stat label="Orders total" value={a.totalOrders} />
        <Stat label="Orders today" value={a.ordersToday} />
        <Stat label="Avg order value" value={formatINR(a.avgOrderValue)} />
        <Stat label="Rating" value={`${r.rating} ★`} />
      </div>
      <p className="mt-3 text-sm font-semibold text-soft">
        {a.delivered} delivered · {a.cancelled} cancelled · {data.menuItems.filter((m) => m.isActive).length}/{data.menuItems.length} dishes active · {r.reviews} kitchen reviews
      </p>

      <Section title="Restaurant & owner">
        <div className="flex flex-wrap gap-4">
          {r.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.image} alt="" className="h-28 w-full rounded-xl border border-ink/10 object-cover sm:w-56" />
          )}
          <dl className="grid min-w-64 flex-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            <Row label="Status">{r.status}</Row>
            <Row label="City">{r.city}</Row>
            <Row label="Area">{r.area}</Row>
            <Row label="Cuisine">{r.cuisine}</Row>
            <Row label="Delivery time">{r.time}</Row>
            <Row label="Minimum order">{formatINR(r.minOrder)}</Row>
            <Row label="Delivery info">{r.delivery}</Row>
            <Row label="Tagline">{r.tagline}</Row>
            <Row label="Rating">{`${r.rating} (${r.reviews} reviews)`}</Row>
            <Row label="Added on">{r.createdAt ? formatDateTime(r.createdAt) : ""}</Row>
            <Row label="Owner name">{r.ownerName}</Row>
            <Row label="Owner email">{r.ownerEmail}</Row>
            <Row label="Owner phone">{r.ownerPhone}</Row>
            <Row label="Owner role">{r.ownerRole}</Row>
            <Row label="Owner since">{r.ownerSince ? formatDateTime(r.ownerSince) : ""}</Row>
          </dl>
        </div>
      </Section>

      <Section title="Orders by status">
        <div className="space-y-2.5">
          {statusBars.map((b) => (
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
      </Section>

      <Section title="Recent orders">
        {data.recentOrders.length === 0 ? (
          <p className="text-sm font-semibold text-soft">No orders yet.</p>
        ) : (
          <div className="space-y-3">
            {data.recentOrders.map((o) => (
              <div key={o.id} className="rounded-xl bg-surface px-4 py-3">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-display font-semibold">{o.publicId}</span>
                  <span className="text-xs font-semibold text-soft">{formatDateTime(o.createdAt)}</span>
                  <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-extrabold uppercase text-accent">{STATUS_LABEL[o.status] || o.status}</span>
                  <span className="ml-auto font-extrabold">{formatINR(o.total)}</span>
                </p>
                <p className="mt-1 truncate text-xs font-semibold text-soft">
                  {o.customerName} · {o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                </p>
              </div>
            ))}
          </div>
        )}
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Best-selling dishes">
          {data.topDishes.length === 0 ? (
            <p className="text-sm font-semibold text-soft">Nothing sold yet.</p>
          ) : (
            <div className="divide-y divide-ink/10">
              {data.topDishes.map((d) => (
                <div key={d.name} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 truncate font-bold">{d.name}</span>
                  <span className="text-xs font-semibold text-soft">{d.qty} sold</span>
                  <span className="font-extrabold">{formatINR(d.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title="Menu">
          {data.menuItems.length === 0 ? (
            <p className="text-sm font-semibold text-soft">No dishes added yet.</p>
          ) : (
            <div className="divide-y divide-ink/10">
              {data.menuItems.map((m) => (
                <div key={m.id} className={`flex items-center gap-3 py-2.5 text-sm ${m.isActive ? "" : "opacity-55"}`}>
                  <span className="min-w-0 flex-1 truncate font-bold">{m.name}</span>
                  <span className="text-xs font-semibold text-soft">{m.tag} · {m.veg ? "Veg" : "Non-veg"}</span>
                  <span className="font-extrabold">{formatINR(m.price)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${m.isActive ? "bg-green-600/10 text-green-600" : "bg-red-500/10 text-red-500"}`}>
                    {m.isActive ? "Live" : "Off"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Section>
      </div>

      <Section title="Latest kitchen reviews">
        {data.reviews.length === 0 ? (
          <p className="text-sm font-semibold text-soft">No reviews yet.</p>
        ) : (
          <div className="space-y-3">
            {data.reviews.map((rev, i) => (
              <div key={i} className="rounded-xl bg-surface px-4 py-3">
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  <span className="inline-flex items-center gap-1 text-accent"><IconStar width={12} height={12} /> {rev.rating}</span>
                  {rev.reviewerName}
                  {rev.verifiedPurchase && <span className="rounded-full bg-green-600/10 px-2 py-0.5 text-[10px] font-extrabold uppercase text-green-600">Verified order</span>}
                  <span className="text-xs font-semibold text-soft">{formatDateTime(rev.createdAt)}</span>
                </p>
                <p className="pretty mt-1 text-sm text-soft">“{rev.body}”</p>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}
