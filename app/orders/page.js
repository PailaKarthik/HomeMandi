"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import { getStoredOrders } from "@/lib/demoStore";
import { DISHES, MENU_POOL } from "@/lib/data";
import PlateLoader from "@/components/PlateLoader";
import { IconArrow, IconCheck, IconShield } from "@/components/icons";

const inr = (n) => `₹${n.toLocaleString("en-IN")}`;
const STEPS = ["Placed", "Preparing", "On the way", "Delivered"];
const STEP_INDEX = { Placed: 0, Preparing: 1, "On the way": 2, Delivered: 3 };

const SAMPLE_ORDER = {
  id: "HM482913",
  createdAt: "2026-12-12T13:20:00.000Z",
  items: [
    { id: DISHES[0].id, name: DISHES[0].name, price: DISHES[0].price, image: DISHES[0].image, qty: 1 },
    { id: MENU_POOL[7].id, name: MENU_POOL[7].name, price: MENU_POOL[7].price, image: MENU_POOL[7].image, qty: 2 },
  ],
  subtotal: 527,
  delivery: 0,
  gst: 26,
  deposit: 99,
  total: 652,
  paymentMethod: "UPI",
  address: { name: "Demo Customer", phone: "9876543210", address: "Road No. 12, Banjara Hills", city: "Hyderabad" },
  status: "Delivered",
  sample: true,
};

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
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    if (!ready || !user) return;
    const stored = getStoredOrders();
    const all = [...stored, SAMPLE_ORDER];
    setOrders(all);
    setExpandedId(all[0]?.id || null);
  }, [ready, user]);

  const reorder = (order) => {
    order.items.forEach((item) => {
      for (let i = 0; i < item.qty; i += 1) addDish(item);
    });
    openCart();
  };

  if (!ready) {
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
            Log in (demo — any details work) to see this order, your past feasts, and place new ones.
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
          Orders you place in this demo live here in your browser — including the steel-thali deposit you&apos;d get back on return.
        </p>

        <div className="mt-10 space-y-5">
          {orders.map((order) => {
            const active = STEP_INDEX[order.status] ?? 1;
            const expanded = expandedId === order.id;
            return (
              <motion.article key={order.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="rounded-[20px] border border-ink/10 bg-card p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-xl font-semibold tracking-tight">{order.id}</p>
                    <p className="mt-0.5 text-xs font-semibold text-soft">
                      {fmtDate(order.createdAt)} · {order.paymentMethod} · {order.address.city}
                      {order.sample && <span className="ml-2 rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">Demo sample</span>}
                    </p>
                  </div>
                  <span className="rounded-full bg-accent/10 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-accent">
                    {order.status}
                  </span>
                </div>

                {/* progress timeline */}
                <div className="mt-6 flex items-start" aria-label={`Order status: ${order.status}`}>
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
                      <div className="flex justify-between"><dt>Delivery</dt><dd className="text-ink">{order.delivery === 0 ? "Free" : inr(order.delivery)}</dd></div>
                      <div className="flex justify-between"><dt>GST (5%)</dt><dd className="text-ink">{inr(order.gst)}</dd></div>
                      <div className="flex justify-between"><dt className="inline-flex items-center gap-1.5"><IconShield width={14} height={14} className="text-accent" />Thali deposit (refundable)</dt><dd className="text-ink">{inr(order.deposit)}</dd></div>
                      <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-extrabold text-ink"><dt>Total paid (dummy)</dt><dd>{inr(order.total)}</dd></div>
                    </dl>
                    <p className="mt-3 text-sm text-soft">
                      Deliver to <span className="font-bold text-ink">{order.address.name}</span> · {order.address.address}, {order.address.city}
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
                </div>
              </motion.article>
            );
          })}
        </div>

        <p className="mt-8 text-center text-xs font-semibold text-soft">Demo orders are stored only in this browser.</p>
      </div>
    </section>
  );
}
