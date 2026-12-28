"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR, formatDateTime } from "@/lib/domain/format";
import { STATUS_LABEL } from "@/lib/domain/order-status";
import PlateLoader from "@/components/ui/PlateLoader";
import { AdminError, Pager, dangerBtnCls, primaryBtnCls, useAdminPaginatedList } from "./ui";

const ADMIN_CANCELLABLE = ["placed", "confirmed", "preparing", "ready"];
// Admins can move the kitchen pipeline forward (e.g. ownerless kitchens).
const ADMIN_NEXT = {
  placed: { status: "confirmed", label: "Confirm" },
  confirmed: { status: "preparing", label: "Start preparing" },
  preparing: { status: "ready", label: "Mark ready" },
};
const PAYMENT_LABEL = { upi: "UPI", card: "Card", cod: "Cash on delivery" };

export default function AdminOrders() {
  const [statusFilter, setStatusFilter] = useState("all");
  const { items: orders, error, busyId, act, mergeItem, pagination, goToPage } = useAdminPaginatedList(
    "/api/admin/orders",
    "orders",
    { limit: 20, params: { status: statusFilter === "all" ? "" : statusFilter } }
  );
  const [expandedId, setExpandedId] = useState(null);

  if (orders === null) {
    return <div className="flex min-h-[40vh] items-center justify-center"><PlateLoader className="h-24 w-24" /></div>;
  }

  const visible = orders;

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">All orders</h2>
      <AdminError error={error} />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="order-status-filter">Filter orders by status</label>
        <select
          id="order-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-full border border-ink/20 bg-surface px-4 py-2 text-xs font-bold outline-none transition-colors focus:border-accent"
        >
          <option value="all">All statuses</option>
          {Object.entries(STATUS_LABEL).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <span className="text-xs font-semibold text-soft">{pagination ? `${pagination.total} total` : `${visible.length} shown`}</span>
      </div>

      <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
        {visible.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No orders match this filter.</p>}
        {visible.map((o, i) => (
          <div key={o.id} className={i > 0 ? "border-t border-ink/10" : ""}>
            <div className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setExpandedId(expandedId === o.id ? null : o.id)}
                aria-expanded={expandedId === o.id}
                className="font-display font-semibold hover:text-accent"
              >
                {o.publicId}
              </button>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-soft">
                {o.restaurantName} · {o.customerName || "Customer"} · {formatDateTime(o.createdAt)}
              </span>
              <span className="text-sm font-bold">{formatINR(o.total)}</span>
              <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{STATUS_LABEL[o.status] || o.status}</span>
              {ADMIN_NEXT[o.status] && (
                <button type="button" disabled={busyId === `ofwd-${o.id}`} onClick={() => act(`ofwd-${o.id}`, () => apiFetch(`/api/restaurant/orders/${o.id}`, { method: "PATCH", body: { status: ADMIN_NEXT[o.status].status } }), (res) => mergeItem(o.id, res.order))} className={primaryBtnCls}>
                  {ADMIN_NEXT[o.status].label}
                </button>
              )}
              {ADMIN_CANCELLABLE.includes(o.status) && (
                <button type="button" disabled={busyId === `ocancel-${o.id}`} onClick={() => act(`ocancel-${o.id}`, () => apiFetch(`/api/orders/${o.id}/cancel`, { method: "POST" }), (res) => mergeItem(o.id, res.order))} className={dangerBtnCls}>
                  Cancel order
                </button>
              )}
            </div>
            {expandedId === o.id && (
              <div className="border-t border-ink/10 bg-surface/60 px-5 py-4 text-sm">
                <p className="font-semibold text-soft">
                  {o.items.map((it) => `${it.qty} × ${it.name}`).join(", ") || "No items"}
                </p>
                <dl className="mt-3 grid max-w-md gap-1 text-soft">
                  <div className="flex justify-between"><dt>Customer</dt><dd className="font-bold text-ink">{o.customerName} · {o.customerPhone}</dd></div>
                  <div className="flex justify-between gap-4"><dt>Address</dt><dd className="text-right font-bold text-ink">{o.address}, {o.city}</dd></div>
                  <div className="flex justify-between"><dt>Payment</dt><dd className="font-bold text-ink">{PAYMENT_LABEL[o.paymentMethod] || o.paymentMethod} · {o.paymentStatus}</dd></div>
                  <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-bold text-ink">{formatINR(o.subtotal)}</dd></div>
                  {o.discount > 0 && <div className="flex justify-between"><dt>Coupon ({o.couponCode})</dt><dd className="font-bold text-ink">-{formatINR(o.discount)}</dd></div>}
                  <div className="flex justify-between"><dt>GST (5%)</dt><dd className="font-bold text-ink">{formatINR(o.gst)}</dd></div>
                  <div className="flex justify-between"><dt>Delivery</dt><dd className="font-bold text-ink">{o.delivery === 0 ? "Free" : formatINR(o.delivery)}</dd></div>
                  <div className="flex justify-between"><dt>Steel thali deposit</dt><dd className="font-bold text-ink">{formatINR(o.deposit)}</dd></div>
                  <div className="flex justify-between border-t border-ink/10 pt-1 font-extrabold text-ink"><dt>Total</dt><dd>{formatINR(o.total)}</dd></div>
                </dl>
                {o.riderName && <p className="mt-2 text-xs font-semibold text-soft">Rider: {o.riderName}</p>}
              </div>
            )}
          </div>
        ))}
      </div>

      <Pager pagination={pagination} onPage={goToPage} busy={!orders} />
    </div>
  );
}
