"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "@/providers/AuthProvider";
import { useCart } from "@/providers/CartProvider";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR, formatDateTime } from "@/lib/domain/format";
import { STATUS_LABEL } from "@/lib/domain/order-status";
import PlateLoader from "@/components/ui/PlateLoader";
import AccessDenied from "@/components/ui/AccessDenied";
import BackButton from "@/components/ui/BackButton";
import { IconArrow, IconCheck, IconChevronRight, IconShield, IconX } from "@/components/ui/icons";

const STEPS = ["Placed", "Preparing", "On the way", "Delivered"];
const STEP_INDEX = { placed: 0, confirmed: 0, preparing: 1, ready: 1, picked_up: 2, delivered: 3, cancelled: -1 };
const PAYMENT_LABEL = { upi: "UPI", card: "Card", cod: "Cash on delivery" };

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
];
const TIME_FILTERS = [
  { id: "all", label: "All time" },
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
];

const chip = (active) =>
  `shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
    active ? "border-accent bg-accent text-onaccent" : "border-ink/15 bg-card text-soft hover:border-accent/60 hover:text-ink"
  }`;

function StatusTracker({ status }) {
  const active = STEP_INDEX[status] ?? 0;
  if (status === "cancelled") return null;
  return (
    <div className="flex items-start" aria-label={`Order status: ${STATUS_LABEL[status]}`}>
      {STEPS.map((label, i) => (
        <div key={label} className={`flex flex-col items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}>
          <div className={`relative flex w-full items-center ${i < STEPS.length - 1 ? "" : "w-auto"}`}>
            {i > 0 && <span className={`h-px flex-1 ${i <= active ? "bg-accent" : "bg-ink/15"}`} />}
            <span className={`z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[11px] font-extrabold ${i <= active ? "border-accent bg-accent text-onaccent" : "border-ink/20 bg-surface text-soft"}`}>
              {i < active ? <IconCheck width={13} height={13} /> : i + 1}
            </span>
            {i < STEPS.length - 1 && <span className={`h-px flex-1 ${i < active ? "bg-accent" : "bg-ink/15"}`} />}
          </div>
          <span className={`mt-2 whitespace-nowrap text-[10px] font-bold uppercase tracking-wide ${i <= active ? "text-ink" : "text-soft"}`}>{label}</span>
        </div>
      ))}
    </div>
  );
}

export default function OrdersPage() {
  const { user, ready } = useAuth();
  const { addDish } = useCart();
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState(null); // order shown in the details dialog
  const [statusFilter, setStatusFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState("all");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await apiFetch("/api/orders");
      setOrders(data.orders || []);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && user?.role === "customer") load();
    if (ready && (!user || user.role !== "customer")) setLoading(false);
  }, [ready, user, load]);

  // Close the details dialog with Escape.
  useEffect(() => {
    if (!selected) return;
    const onKey = (e) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = startOfToday.getTime() - 6 * 86400000;
    const monthAgo = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    return orders.filter((o) => {
      if (statusFilter === "active" && ["delivered", "cancelled"].includes(o.status)) return false;
      if (statusFilter === "delivered" && o.status !== "delivered") return false;
      if (statusFilter === "cancelled" && o.status !== "cancelled") return false;
      const t = new Date(o.createdAt).getTime();
      if (timeFilter === "today" && t < startOfToday.getTime()) return false;
      if (timeFilter === "week" && t < weekAgo) return false;
      if (timeFilter === "month" && t < monthAgo) return false;
      if (q && !o.publicId.toLowerCase().includes(q) && !(o.restaurantName || "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [orders, statusFilter, timeFilter, query]);

  const reorder = (order) => {
    order.items
      .filter((i) => i.menuItemId)
      .forEach((item) => {
        for (let n = 0; n < item.qty; n += 1) {
          addDish({ id: item.menuItemId, name: item.name, price: item.price, image: item.image, restaurantId: order.restaurantId, restaurantName: order.restaurantName });
        }
      });
    router.push("/checkout");
  };

  if (!ready || (user && loading)) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-28 w-28" />
      </div>
    );
  }

  if (!user) {
    return (
      <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
        <div className="mx-auto max-w-md rounded-[24px] border border-ink/10 bg-card p-8 text-center sm:p-10">
          <PlateLoader className="mx-auto h-24 w-24" />
          <h1 className="balance mt-6 text-3xl font-extrabold tracking-tight">Your orders</h1>
          <p className="pretty mt-3 text-sm leading-relaxed text-soft">
            Log in to see your orders and place new orders.
          </p>
          <Link href="/login?next=/orders" className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent">
            Log in to view orders <IconArrow width={16} height={16} />
          </Link>
        </div>
      </section>
    );
  }

  if (user.role !== "customer") return <AccessDenied requiredRole="customer" />;

  const hasFilters = statusFilter !== "all" || timeFilter !== "all" || query.trim();

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3">
          <BackButton fallback="/account" />
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">My orders</h1>
        </div>

        {loadError && (
          <p role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
            {loadError}
          </p>
        )}

        {!loading && orders.length > 0 && (
          <>
            <label className="relative mt-5 block max-w-sm">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                  <circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" />
                </svg>
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search order number or restaurant…"
                aria-label="Search orders"
                className="w-full rounded-full border border-ink/15 bg-card py-2.5 pl-10 pr-4 text-sm font-medium outline-none transition-colors placeholder:text-soft/70 focus:border-accent/70"
              />
            </label>

            <div className="mt-3 space-y-2">
              <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="tablist" aria-label="Filter by status">
                {STATUS_FILTERS.map((f) => (
                  <button key={f.id} type="button" role="tab" aria-selected={statusFilter === f.id} onClick={() => setStatusFilter(f.id)} className={chip(statusFilter === f.id)}>{f.label}</button>
                ))}
              </div>
              <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="tablist" aria-label="Filter by time">
                {TIME_FILTERS.map((f) => (
                  <button key={f.id} type="button" role="tab" aria-selected={timeFilter === f.id} onClick={() => setTimeFilter(f.id)} className={chip(timeFilter === f.id)}>{f.label}</button>
                ))}
              </div>
            </div>
          </>
        )}

        {!loading && orders.length === 0 && !loadError && (
          <div className="mt-8 rounded-[20px] border border-dashed border-ink/20 bg-card p-10 text-center">
            <p className="text-lg font-bold">No orders yet</p>
            <p className="pretty mx-auto mt-2 max-w-sm text-sm leading-relaxed text-soft">
              Your first mandi is one tap away.
            </p>
            <Link href="/mandis" className="mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent">
              Browse dishes <IconArrow width={15} height={15} />
            </Link>
          </div>
        )}

        {!loading && orders.length > 0 && filtered.length === 0 && (
          <div className="mt-6 rounded-[20px] border border-dashed border-ink/20 bg-card p-8 text-center">
            <p className="text-base font-bold">No orders match these filters</p>
            <button
              type="button"
              onClick={() => { setStatusFilter("all"); setTimeFilter("all"); setQuery(""); }}
              className="mt-3 text-sm font-bold text-accent hover:underline"
            >
              Clear filters
            </button>
          </div>
        )}

        {/* compact order cards → tap opens full details */}
        <div className="mt-5 space-y-2.5">
          {filtered.map((order) => {
            const firstItem = order.items?.[0];
            const restCount = (order.items || []).reduce((s, i) => s + i.qty, 0) - (firstItem?.qty || 0);
            return (
              <button
                key={order.id}
                type="button"
                onClick={() => setSelected(order)}
                aria-label={`View details of order ${order.publicId}`}
                className="flex w-full items-center gap-3 rounded-2xl border border-ink/10 bg-card px-4 py-3 text-left transition-colors hover:border-accent/50 hover:bg-accent/5"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-sm font-extrabold">{order.publicId}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${order.status === "cancelled" ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-accent/10 text-accent"}`}>
                      {STATUS_LABEL[order.status] || order.status}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs font-medium text-soft">
                    {order.restaurantName} · {firstItem ? `${firstItem.qty} × ${firstItem.name}` : ""}
                    {restCount > 0 ? ` +${restCount} more` : ""}
                  </span>
                  <span className="mt-0.5 block text-[11px] font-semibold text-soft">{formatDateTime(order.createdAt)}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-extrabold">{formatINR(order.total)}</span>
                  <span className="mt-0.5 flex items-center justify-end gap-0.5 text-[11px] font-bold text-accent">
                    Details <IconChevronRight width={12} height={12} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* order details dialog */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-6"
            onClick={() => setSelected(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Order ${selected.publicId} details`}
          >
            <motion.div
              initial={{ y: 48, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 48, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-ink/10 bg-surface p-6 shadow-lift sm:rounded-[24px]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-xl font-extrabold tracking-tight">{selected.publicId}</h2>
                  <p className="mt-0.5 text-xs font-semibold text-soft">
                    {formatDateTime(selected.createdAt)} · {selected.restaurantName} · {selected.city}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] ${selected.status === "cancelled" ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-accent/10 text-accent"}`}>
                  {STATUS_LABEL[selected.status] || selected.status}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close order details"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink/15 transition-colors hover:border-accent/60 hover:text-accent"
                >
                  <IconX width={16} height={16} />
                </button>
              </div>

              {selected.status !== "cancelled" && (
                <div className="mt-6">
                  <StatusTracker status={selected.status} />
                  {selected.riderName && (
                    <p className="mt-3 text-sm font-semibold text-soft">Delivery partner: <span className="font-bold text-ink">{selected.riderName}</span></p>
                  )}
                </div>
              )}

              <ul className="mt-6 space-y-1.5 border-t border-ink/10 pt-5 text-sm">
                {(selected.items || []).map((item) => (
                  <li key={item.id} className="flex items-baseline justify-between gap-4">
                    <span className="min-w-0 truncate font-semibold"><span className="text-soft">{item.qty} ×</span> {item.name}</span>
                    <span className="shrink-0 font-bold">{formatINR(item.price * item.qty)}</span>
                  </li>
                ))}
              </ul>

              <dl className="mt-5 space-y-1.5 border-t border-dashed border-ink/15 pt-4 text-sm font-semibold text-soft">
                <div className="flex justify-between"><dt>Subtotal</dt><dd className="text-ink">{formatINR(selected.subtotal)}</dd></div>
                {selected.discount > 0 && (
                  <div className="flex justify-between text-accent"><dt>Coupon {selected.couponCode}</dt><dd>−{formatINR(selected.discount)}</dd></div>
                )}
                <div className="flex justify-between"><dt>Delivery</dt><dd className="text-ink">{selected.delivery === 0 ? "Free" : formatINR(selected.delivery)}</dd></div>
                <div className="flex justify-between"><dt>GST (5%)</dt><dd className="text-ink">{formatINR(selected.gst)}</dd></div>
                <div className="flex justify-between"><dt className="inline-flex items-center gap-1.5"><IconShield width={14} height={14} className="text-accent" />Steel thali deposit (refundable)</dt><dd className="text-ink">{formatINR(selected.deposit)}</dd></div>
                <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-extrabold text-ink"><dt>Total</dt><dd>{formatINR(selected.total)}</dd></div>
                <div className="flex justify-between"><dt>Payment</dt><dd className="capitalize text-ink">{PAYMENT_LABEL[selected.paymentMethod] || selected.paymentMethod} · {selected.paymentStatus}</dd></div>
              </dl>

              <p className="mt-4 rounded-2xl bg-card px-4 py-3 text-sm text-soft">
                <span className="font-bold text-ink">Deliver to {selected.customerName}</span>
                <span className="block">{selected.address}, {selected.city}</span>
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => reorder(selected)} className="rounded-full bg-ink px-5 py-2.5 text-[13px] font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent">
                  Reorder
                </button>
                {/* Cancellation is not available yet — blurred "coming soon" state */}
                <span className="relative inline-block" aria-disabled="true">
                  <button type="button" disabled className="pointer-events-none rounded-full border border-red-500/40 px-5 py-2.5 text-[13px] font-bold text-red-600 opacity-60 blur-[1.5px] dark:text-red-400">
                    Cancel order
                  </button>
                  <span className="absolute -right-2 -top-2 rounded-full bg-accent px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-onaccent shadow-lift">
                    Coming soon
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-soft">Cancellation is not available yet.</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
