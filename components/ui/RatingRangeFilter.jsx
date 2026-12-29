"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Rating filter — a normal filter button first ("Rating: Any rating").
 * Clicking it opens a small panel containing ONLY the rating bar:
 * one horizontal slider (0–5, applies live while dragging) whose drag
 * thumb is a small mandi plate icon, plus the current value and a ×
 * to clear. The panel auto-aligns to stay fully on-screen on mobile
 * (measured against the viewport before opening, like FilterSelect).
 * The bar is never shown by default — only after the button is tapped.
 */
export default function RatingRangeFilter({ value, onChange, align = "left" }) {
  const [open, setOpen] = useState(false);
  const [panelRight, setPanelRight] = useState(align === "right");
  const ref = useRef(null);

  const num = Number(value) || 0;
  const isDefault = num === 0;
  const label = isDefault ? "Any rating" : `${num.toFixed(1)}+`;

  // Keep the panel inside the screen on mobile (no clipped/vanishing panels).
  const toggle = () => {
    if (!open && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const w = Math.min(288, window.innerWidth - 24);
      let right = align === "right";
      if (rect.left + w > window.innerWidth - 12) right = true;
      if (right && rect.right - w < 12) right = false;
      setPanelRight(right);
    }
    setOpen((o) => !o);
  };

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

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Rating filter"
        onClick={toggle}
        className={`flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11px] font-bold transition-colors sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-xs ${
          isDefault
            ? "border-ink/15 bg-card text-ink hover:border-accent/60"
            : "border-accent bg-accent/10 text-accent"
        }`}
      >
        <span>
          Rating: <span className={isDefault ? "text-soft" : ""}>{label}</span>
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
          aria-label="Rating bar"
          className={`absolute top-full z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-ink/10 bg-card p-3 shadow-lift sm:p-4 ${
            panelRight ? "right-0" : "left-0"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="shrink-0 text-[11px] font-extrabold tabular-nums text-soft">0</span>
            <input
              type="range"
              min="0"
              max="5"
              step="0.1"
              value={num}
              onChange={(e) => onChange(Number(e.target.value))}
              aria-label="Minimum rating"
              className="rating-slider min-w-0 flex-1 touch-pan-y"
              style={{ "--rating-fill": `${(num / 5) * 100}%` }}
            />
            <span className="shrink-0 text-[11px] font-extrabold tabular-nums text-soft">5</span>
            <span className={`w-10 shrink-0 text-right text-sm font-extrabold tabular-nums ${isDefault ? "text-soft" : "text-accent"}`}>
              {isDefault ? "Any" : `${num.toFixed(1)}+`}
            </span>
            {!isDefault && (
              <button
                type="button"
                onClick={() => onChange(0)}
                aria-label="Clear rating filter"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink/10 text-xs font-extrabold leading-none text-soft transition-colors hover:bg-accent hover:text-onaccent"
              >
                ×
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
