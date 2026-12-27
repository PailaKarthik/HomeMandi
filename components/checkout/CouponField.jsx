"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { IconCheck, IconTag, IconX } from "@/components/ui/icons";
import { formatINR } from "@/lib/domain/format";

/**
 * Checkout coupon picker — one nice dropdown, done properly:
 * - The input shows the chosen/typed code; the chevron opens a rich
 *   dropdown list of live coupons (code, value, terms).
 * - Typing filters the list; picking a coupon fills the input AND applies it.
 * - "Apply" validates a manually typed code against the server.
 * - Only ONE coupon can be applied at a time (single coupon state on the
 *   page): applying a new one replaces it, and the applied state shows a
 *   remove button instead of the input.
 */
export default function CouponField({ coupons, code, onCodeChange, coupon, message, onApply, onRemove }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const typed = code.trim().toLowerCase();
  const visible = useMemo(
    () =>
      typed
        ? coupons.filter(
            (c) =>
              c.code.toLowerCase().includes(typed) ||
              (c.title || "").toLowerCase().includes(typed)
          )
        : coupons,
    [coupons, typed]
  );

  const pick = (couponCode) => {
    onCodeChange(couponCode); // chosen value lands in the input
    onApply(couponCode); // and applies immediately (replaces any old one)
    setOpen(false);
  };

  const isOk = message?.startsWith("Applied");
  const isChecking = message === "Checking…";

  // Applied state — tidy ticket with a remove button, no input shown.
  if (coupon) {
    return (
      <div>
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-accent/50 bg-accent/10 p-3.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-onaccent">
            <IconCheck width={16} height={16} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold tracking-wide">{coupon.code}</p>
            <p className="text-[11px] font-bold text-accent">Applied — you save {formatINR(coupon.discount)}</p>
          </div>
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove coupon"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-accent/40 text-accent transition-colors hover:bg-accent hover:text-onaccent"
          >
            <IconX width={13} height={13} />
          </button>
        </div>
        {message && (
          <p className={`mt-2 text-xs font-semibold ${isOk ? "text-accent" : "text-soft"}`}>{message}</p>
        )}
      </div>
    );
  }

  return (
    <div>
      <label htmlFor="coupon-input" className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.18em] text-soft">
        Coupon <span className="normal-case tracking-normal text-soft/70">(one per order)</span>
      </label>

      <div ref={ref} className="relative">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft">
              <IconTag width={16} height={16} />
            </span>
            <input
              id="coupon-input"
              value={code}
              onChange={(e) => { onCodeChange(e.target.value.toUpperCase()); setOpen(true); }}
              onFocus={() => setOpen(true)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onApply(code); setOpen(false); } }}
              placeholder="Enter or choose a code"
              aria-label="Coupon code"
              autoComplete="off"
              className="w-full rounded-xl border border-ink/15 bg-surface py-3 pl-10 pr-10 text-sm font-bold uppercase tracking-wide outline-none transition-colors placeholder:font-medium placeholder:normal-case placeholder:tracking-normal placeholder:text-soft/60 focus:border-accent"
            />
            <button
              type="button"
              aria-label={open ? "Close coupon list" : "Choose a coupon"}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-soft transition-colors hover:bg-accent/10 hover:text-accent"
            >
              <svg
                width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden
                className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </div>
          <button
            type="button"
            onClick={() => { onApply(code); setOpen(false); }}
            className="shrink-0 rounded-xl bg-ink px-4 py-3 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent"
          >
            Apply
          </button>
        </div>

        {open && (
          <div
            role="listbox"
            aria-label="Available coupons"
            className="absolute inset-x-0 top-full z-40 mt-2 max-h-[320px] overflow-y-auto rounded-2xl border border-ink/10 bg-card p-1.5 shadow-lift"
          >
            {coupons.length === 0 ? (
              <p className="px-3 py-3 text-[13px] font-semibold text-soft">
                No coupons available right now. Type a code from the Offers page and press Apply.
              </p>
            ) : visible.length === 0 ? (
              <p className="px-3 py-3 text-[13px] font-semibold text-soft">
                No coupon matches “{code.trim()}”. Press Apply to check it anyway.
              </p>
            ) : (
              visible.map((c) => {
                const selected = code.trim().toUpperCase() === c.code.toUpperCase();
                return (
                  <button
                    key={c.code}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => pick(c.code)}
                    className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors ${
                      selected ? "bg-accent/10" : "hover:bg-accent/5"
                    }`}
                  >
                    {/* ticket stub */}
                    <span className="shrink-0 rounded-lg border border-dashed border-accent/50 bg-accent/10 px-2.5 py-1.5 text-center">
                      <span className="block text-[12px] font-extrabold leading-none text-accent">{c.value}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-extrabold tracking-wide">{c.code}</span>
                        {selected && <IconCheck width={14} height={14} className="shrink-0 text-accent" />}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] font-semibold text-soft">
                        {c.title}{c.note ? ` · ${c.note}` : ""}
                      </span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${selected ? "bg-accent text-onaccent" : "bg-ink/5 text-ink"}`}>
                      {selected ? "Chosen" : "Use"}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {message && (
        <p
          role={isOk || isChecking ? undefined : "alert"}
          className={`mt-2 text-xs font-semibold ${isOk ? "text-accent" : isChecking ? "text-soft" : "text-red-500"}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
