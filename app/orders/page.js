"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import { apiFetch } from "@/lib/apiClient";
import PlateLoader from "@/components/PlateLoader";
import { IconArrow, IconCheck, IconShield } from "@/components/icons";

const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const STEPS = ["Placed", "Preparing", "On the way", "Delivered"];
const STEP_INDEX = { placed: 0, confirmed: 0, preparing: 1, ready: 1, picked_up: 2, delivered: 3, cancelled: -1 };
const STATUS_LABEL = {
  placed: "Placed",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready for pickup",
  picked_up: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
const PAYMENT_LABEL = { upi: "UPI", card: "Card", cod: "Cash on delivery" };

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function OrdersPage() {
  const { user, ready } = useAuth();
  const { addDish, openCart } = useCart();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await apiFetch("/api/orders");
      setOrders(data.orders || []);
      setExpandedId(data.orders?.[0]?.id || null);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && user) load();
    if (ready && !user) setLoading(false);
  }, [ready, user, load]);

  const reorder = (order) => {
    order.items
      .filter((i) => i.menuItemId)
      .forEach((item) => {
        for (let n = 0; n < item.qty; n += 1) {
          addDish({ id: item.menuItemId, name: item.name, price: item.price, image: item.image, restaurantId: order.restaurantId, restaurantName: order.restaurantName });
        }
      });
    openCart();
  };

  const cancel = async (order) => {
    setBusyId(order.id);
    try {
      await apiFetch(`/api/orders/${order.id}/cancel`, { method: "POST" });
      await load();
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (!ready || (user && loading)) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center pt-28">
        <PlateLoader className="h-28 w-28" />
      </div>
    );
  }

  if (!user) {
    return (
      <section className="shell pb-20 pt-28 sm:pt-32">
        <div className="mx-auto max-w-md rounded-[24px] border border-ink/10 bg-card p-8 text-center sm:p-10">
          <PlateLoader className="mx-auto h-24 w-24" />
          <h1 className="balance mt-6 text-3xl font-extrabold tracking-tight">
            Your orders live <em className="font-display font-medium italic text-accent">here</em>
          </h1>
          <p className="pretty mt-3 text-sm leading-relaxed text-soft">
            Log in to see this order, your past feasts, and place new ones.
          </p>
          <Link href="/login?next=/orders" className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent">
            Log in to view orders <IconArrow width={16} height={16} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="shell pb-20 pt-24 sm:pt-32">
      <div className="mx-auto max-w-4xl">
        <p className="eyebrow"><span aria-hidden className="h-px w-8 bg-accent" /> Your orders</p>
        <h1 className="balance mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
          Past <em className="font-display font-medium italic text-accent">feasts</em>
        </h1>
        <p className="pretty mt-4 max-w-xl text-base leading-relaxed text-soft">
          Live status from the kitchen and your rider — including the refundable steel-thali deposit.
        </p>

        {loadError && (
          <p role="alert" className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
            {loadError}
          </p>
        )}

        {!loading && orders.length === 0 && !loadError && (
          <div className="mt-10 rounded-[20px] border border-dashed border-ink/20 bg-card p-10 text-center">
            <p className="text-lg font-bold">No orders yet</p>
            <p className="pretty mx-auto mt-2 max-w-sm text-sm leading-relaxed text-soft">
              Your first slow-cooked mandi is one tap away.
            </p>
            <Link href="/mandis" className="mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent">
              Browse mandis <IconArrow width={15} height={15} />
            </Link>
          </div>
        )}

        <div className="mt-10 space-y-5">
          {orders.map((order) => {
            const active = STEP_INDEX[order.status] ?? 0;
            const expanded = expandedId === order.id;
            const cancellable = order.status === "placed" || order.status === "confirmed";
            return (
              <motion.article key={order.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="rounded-[20px] border border-ink/10 bg-card p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-xl font-semibold tracking-tight">{order.publicId}</p>
                    <p className="mt-0.5 text-xs font-semibold text-soft">
                      {fmtDate(order.createdAt)} · {PAYMENT_LABEL[order.paymentMethod] || order.paymentMethod} · {order.restaurantName} · {order.city}
                      {order.riderName && <span className="ml-2">Rider: {order.riderName}</span>}
                    </p>
                  </div>
                  <span className="rounded-full bg-accent/10 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-accent">
                    {STATUS_LABEL[order.status] || order.status}
                  </span>
                </div>

                {order.status !== "cancelled" && (
                  <div className="mt-6 flex items-start" aria-label={`Order status: ${STATUS_LABEL[order.status]}`}>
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
                )}

                <ul className="mt-6 space-y-1.5 border-t border-ink/10 pt-5 text-sm">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex items-baseline justify-between gap-4">
                      <span className="min-w-0 truncate font-semibold"><span className="text-soft">{item.qty} ×</span> {item.name}</span>
                      <span className="shrink-0 font-bold">{inr(item.price * item.qty)}</span>
                    </li>
                  ))}
                </ul>

                {expanded && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
                    <dl className="mt-5 space-y-1.5 border-t border-dashed border-ink/15 pt-4 text-sm font-semibold text-soft">
                      <div className="flex justify-between"><dt>Subtotal</dt><dd className="text-ink">{inr(order.subtotal)}</dd></div>
                      {order.discount > 0 && (
                        <div className="flex justify-between text-accent"><dt>Coupon {order.couponCode}</dt><dd>−{inr(order.discount)}</dd></div>
                      )}
                      <div className="flex justify-between"><dt>Delivery</dt><dd className="text-ink">{order.delivery === 0 ? "Free" : inr(order.delivery)}</dd></div>
                      <div className="flex justify-between"><dt>GST (5%)</dt><dd className="text-ink">{inr(order.gst)}</dd></div>
                      <div className="flex justify-between"><dt className="inline-flex items-center gap-1.5"><IconShield width={14} height={14} className="text-accent" />Thali deposit (refundable)</dt><dd className="text-ink">{inr(order.deposit)}</dd></div>
                      <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-extrabold text-ink"><dt>Total</dt><dd>{inr(order.total)}</dd></div>
                      <div className="flex justify-between"><dt>Payment status</dt><dd className="capitalize text-ink">{order.paymentStatus}</dd></div>
                    </dl>
                    <p className="mt-3 text-sm text-soft">
                      Deliver to <span className="font-bold text-ink">{order.customerName}</span> · {order.address}, {order.city}
                    </p>
                  </motion.div>
                )}

                <div className="mt-6 flex flex-wrap gap-3 border-t border-ink/10 pt-5">
                  <button type="button" onClick={() => reorder(order)} className="rounded-full bg-ink px-5 py-2.5 text-[13px] font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent">
                    Reorder
                  </button>
                  <button type="button" onClick={() => setExpandedId(expanded ? null : order.id)} aria-expanded={expanded} className="rounded-full border border-ink/20 px-5 py-2.5 text-[13px] font-bold transition-colors hover:border-accent hover:text-accent">
                    {expanded ? "Hide bill" : "View bill"}
                  </button>
                  {cancellable && (
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => cancel(order)}
                      className="rounded-full border border-red-500/40 px-5 py-2.5 text-[13px] font-bold text-red-600 transition-colors hover:bg-red-500/10 disabled:opacity-60 dark:text-red-400"
                    >
                      {busyId === order.id ? "Cancelling…" : "Cancel order"}
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
