"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Price filter button with a dropdown panel: the user types their own
 * min/max price (₹) and presses Apply. Clear resets to any price.
 * Button shows the chosen range ("Price: ₹199–₹499").
 */
export default function PriceRangeFilter({ min, max, onChange, align = "left" }) {
  const [open, setOpen] = useState(false);
  const [draftMin, setDraftMin] = useState("");
  const [draftMax, setDraftMax] = useState("");
  const [msg, setMsg] = useState("");
  const [panelRight, setPanelRight] = useState(align === "right");
  const ref = useRef(null);

  // Keep the panel inside the screen on mobile (no clipped/vanishing panels).
  const toggle = () => {
    if (!open && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const w = 260;
      let right = align === "right";
      if (rect.left + w > window.innerWidth - 12) right = true;
      if (right && rect.right - w < 12) right = false;
      setPanelRight(right);
    }
    setOpen((o) => !o);
  };

  const isDefault = min == null && max == null;
  const label = isDefault
    ? "Any price"
    : min != null && max != null
      ? `₹${min}–₹${max}`
      : min != null
        ? `₹${min}+`
        : `Up to ₹${max}`;

  useEffect(() => {
    if (!open) return;
    setDraftMin(min == null ? "" : String(min));
    setDraftMax(max == null ? "" : String(max));
    setMsg("");
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, min, max]);

  const apply = () => {
    const lo = draftMin.trim() === "" ? null : Number(draftMin);
    const hi = draftMax.trim() === "" ? null : Number(draftMax);
    if ((lo != null && (Number.isNaN(lo) || lo < 0)) || (hi != null && (Number.isNaN(hi) || hi < 0))) {
      setMsg("Enter a valid price.");
      return;
    }
    if (lo != null && hi != null && lo > hi) {
      setMsg("Minimum price can’t be more than maximum price.");
      return;
    }
    onChange(lo, hi);
    setOpen(false);
  };

  const clear = () => {
    onChange(null, null);
    setOpen(false);
  };

  const inputCls =
    "w-full rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-sm font-bold outline-none transition-colors placeholder:font-medium placeholder:text-soft/70 focus:border-accent";

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Price filter"
        onClick={toggle}
        className={`flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11px] font-bold transition-colors sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-xs ${
          isDefault
            ? "border-ink/15 bg-card text-ink hover:border-accent/60"
            : "border-accent bg-accent/10 text-accent"
        }`}
      >
        <span>
          Price: <span className={isDefault ? "text-soft" : ""}>{label}</span>
        </span>
        <svg
          width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Price options"
          className={`absolute top-full z-50 mt-2 w-[248px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-ink/10 bg-card p-3 shadow-lift sm:p-4 ${
            panelRight ? "right-0" : "left-0"
          }`}
        >
          <p className="text-xs font-extrabold text-ink">Price range</p>
          <p className="mt-0.5 text-[11px] font-semibold text-soft">Leave a box blank for no limit.</p>
          <div className="mt-3 flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <label htmlFor="price-min" className="mb-1 block text-[10px] font-bold uppercase tracking-[0.16em] text-soft">Min ₹</label>
              <input
                id="price-min"
                type="number" min="0" inputMode="numeric" value={draftMin}
                onChange={(e) => setDraftMin(e.target.value)}
                placeholder="Any" className={inputCls}
              />
            </div>
            <span className="mt-5 shrink-0 font-bold text-soft">–</span>
            <div className="min-w-0 flex-1">
              <label htmlFor="price-max" className="mb-1 block text-[10px] font-bold uppercase tracking-[0.16em] text-soft">Max ₹</label>
              <input
                id="price-max"
                type="number" min="0" inputMode="numeric" value={draftMax}
                onChange={(e) => setDraftMax(e.target.value)}
                placeholder="Any" className={inputCls}
                onKeyDown={(e) => { if (e.key === "Enter") apply(); }}
              />
            </div>
          </div>
          {msg && <p className="mt-2 text-[11px] font-bold text-red-500">{msg}</p>}
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button" onClick={apply}
              className="flex-1 rounded-full bg-accent px-4 py-2.5 text-xs font-extrabold text-onaccent transition-colors hover:opacity-90"
            >
              Apply
            </button>
            {!isDefault && (
              <button
                type="button" onClick={clear}
                className="rounded-full border border-ink/15 px-4 py-2.5 text-xs font-extrabold text-soft transition-colors hover:border-accent/60 hover:text-accent"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
