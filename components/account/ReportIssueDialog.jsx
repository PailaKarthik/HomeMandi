
"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { apiFetch } from "@/lib/client/api-client";
import { formatDateTime } from "@/lib/domain/format";
import { IconCheck, IconX } from "@/components/ui/icons";

const CATEGORIES = [
  { value: "order", label: "Order problem" },
  { value: "delivery", label: "Delivery problem" },
  { value: "payment", label: "Payment" },
  { value: "food_quality", label: "Food quality" },
  { value: "account", label: "Account" },
  { value: "other", label: "Other" },
];

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-3.5 py-2.5 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";

export default function ReportIssueDialog({ open, onClose }) {
  const [mounted, setMounted] = useState(false);
  const [category, setCategory] = useState("order");
  const [message, setMessage] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [mine, setMine] = useState([]);

  useEffect(() => setMounted(true), []);

  const loadMine = useCallback(async () => {
    try {
      const data = await apiFetch("/api/complaints");
      setMine(data.complaints || []);
    } catch {
      // Complaint history is best-effort.
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const data = await apiFetch("/api/orders?limit=50");
      setOrders(data.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setError("");
      setSent(false);
      loadMine();
      loadOrders();
    }
  }, [open, loadMine, loadOrders]);

  if (!mounted || !open) return null;

  const submit = async (e) => {
    e.preventDefault();

    if (!message.trim()) {
      setError("Please describe the issue.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      await apiFetch("/api/complaints", {
        method: "POST",
        body: {
          category,
          message: message.trim(),
          orderId: selectedOrderId || null,
        },
      });

      setSent(true);
      setMessage("");
      setSelectedOrderId("");
      await loadMine();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="anim-fade fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Report an issue"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="anim-sheet max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-ink/10 bg-surface p-5 shadow-lift sm:rounded-[24px] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">
              Report an issue
            </h2>
            <p className="mt-1 text-sm font-medium text-soft">
              Tell us what happened. Our support team will review your report.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink/15 transition-colors hover:border-accent/60 hover:text-accent"
          >
            <IconX width={16} height={16} />
          </button>
        </div>

        {sent && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-accent/10 px-4 py-3 text-sm font-bold text-accent">
            <IconCheck width={16} height={16} />
            Report sent. Thank you — we will check it.
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400"
          >
            {error}
          </p>
        )}

        <form onSubmit={submit} className="mt-5 space-y-3">
          <div>
            <label
              htmlFor="report-category"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft"
            >
              What is it about?
            </label>
            <select
              id="report-category"
              className={inputCls}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="report-order"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft"
            >
              Related order (optional)
            </label>

            <select
              id="report-order"
              className={inputCls}
              value={selectedOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              disabled={ordersLoading}
            >
              <option value="">
                {ordersLoading ? "Loading your orders..." : "No specific order"}
              </option>
              {orders.map((order) => (
                <option key={order.id} value={order.id}>
                  {order.publicId} — {order.restaurantName} — {order.status}
                </option>
              ))}
            </select>

            <p className="mt-1 text-[11px] font-medium text-soft">
              {ordersLoading
                ? "Fetching your recent orders."
                : orders.length > 0
                  ? "Choose the order related to your issue, if applicable."
                  : "No recent orders found. You can still submit a report."}
            </p>
          </div>

          <div>
            <label
              htmlFor="report-message"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft"
            >
              What went wrong?
            </label>
            <textarea
              id="report-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
              placeholder="Example: My order arrived late and the thali was missing."
              className={`${inputCls} resize-none`}
            />
            <p className="mt-1 text-right text-[11px] font-semibold text-soft">
              {message.length}/1000
            </p>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-accent py-3 text-sm font-extrabold text-onaccent transition-colors hover:brightness-110 disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send report"}
          </button>
        </form>

        {mine.length > 0 && (
          <div className="mt-6 border-t border-ink/10 pt-5">
            <p className="text-sm font-extrabold">Your reports</p>

            <ul className="mt-3 space-y-2">
              {mine.map((c) => (
                <li
                  key={c.id}
                  className="rounded-xl border border-ink/10 bg-card px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold">
                      {CATEGORIES.find((x) => x.value === c.category)?.label ||
                        c.category}
                    </span>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                        c.status === "open"
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          : "bg-green-600/10 text-green-600 dark:text-green-400"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>

                  <p className="pretty mt-1 line-clamp-2 text-[13px] font-medium text-soft">
                    {c.message}
                  </p>

                  {c.orderId && (
                    <p className="mt-1 text-[11px] font-semibold text-soft">
                      Order reference attached
                    </p>
                  )}

                  {c.adminNote && (
                    <div className="mt-3 rounded-lg bg-accent/5 p-3">
                      <p className="text-[10px] font-extrabold uppercase tracking-wide text-accent">
                        Support team response
                      </p>
                      <p className="mt-1 text-xs font-medium">
                        {c.adminNote}
                      </p>
                    </div>
                  )}

                  <p className="mt-1 text-[11px] font-semibold text-soft">
                    {formatDateTime(c.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
