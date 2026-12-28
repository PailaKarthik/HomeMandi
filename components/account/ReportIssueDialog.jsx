"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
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

/**
 * "Report an issue" dialog (account page). Sends a complaint to the
 * admin panel's User complaints section and shows the user's own
 * reports with their status below the form.
 */
export default function ReportIssueDialog({ open, onClose }) {
  const [mounted, setMounted] = useState(false);
  const [category, setCategory] = useState("order");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [mine, setMine] = useState([]);

  useEffect(() => setMounted(true), []);

  const loadMine = useCallback(async () => {
    try {
      const data = await apiFetch("/api/complaints");
      setMine(data.complaints || []);
    } catch { /* list is best-effort */ }
  }, []);

  useEffect(() => {
    if (open) {
      setError(""); setSent(false);
      loadMine();
    }
  }, [open, loadMine]);

  if (!mounted || !open) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return setError("Please describe the issue.");
    setBusy(true); setError("");
    try {
      await apiFetch("/api/complaints", { method: "POST", body: { category, message: message.trim() } });
      setSent(true);
      setMessage("");
      await loadMine();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-6"
        onClick={onClose}
        role="dialog" aria-modal="true" aria-label="Report an issue"
      >
        <motion.div
          initial={{ y: 48, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 48, opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-ink/10 bg-surface p-6 shadow-lift sm:rounded-[24px]"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">Report an issue</h2>
              <p className="mt-1 text-xs font-semibold text-soft">Our team reads every report in the admin panel.</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close report dialog" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink/15 transition-colors hover:border-accent/60 hover:text-accent">
              <IconX width={16} height={16} />
            </button>
          </div>

          {sent && (
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-accent/10 px-4 py-3 text-sm font-bold text-accent">
              <IconCheck width={16} height={16} /> Report sent. Thank you — we will check it.
            </p>
          )}
          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>
          )}

          <form onSubmit={submit} className="mt-5 space-y-3">
            <div>
              <label htmlFor="report-category" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">What is it about?</label>
              <select id="report-category" className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="report-message" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">What went wrong?</label>
              <textarea
                id="report-message" rows={4} value={message} onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
                placeholder="Example: my order arrived 50 minutes late and the thali was missing."
                className={`${inputCls} resize-none`}
              />
              <p className="mt-1 text-right text-[11px] font-semibold text-soft">{message.length}/1000</p>
            </div>
            <button type="submit" disabled={busy} className="w-full rounded-full bg-accent py-3 text-sm font-extrabold text-onaccent transition-colors hover:brightness-110 disabled:opacity-50">
              {busy ? "Sending…" : "Send report"}
            </button>
          </form>

          {mine.length > 0 && (
            <div className="mt-6 border-t border-ink/10 pt-5">
              <p className="text-sm font-extrabold">Your reports</p>
              <ul className="mt-3 space-y-2">
                {mine.map((c) => (
                  <li key={c.id} className="rounded-xl border border-ink/10 bg-card px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold">
                        {CATEGORIES.find((x) => x.value === c.category)?.label || c.category}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${c.status === "open" ? "bg-amber-500/15 text-amber-600 dark:text-amber-400" : "bg-green-600/10 text-green-600 dark:text-green-400"}`}>
                        {c.status}
                      </span>
                    </div>
                    <p className="pretty mt-1 line-clamp-2 text-[13px] font-medium text-soft">{c.message}</p>
                    <p className="mt-1 text-[11px] font-semibold text-soft">{formatDateTime(c.createdAt)}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
