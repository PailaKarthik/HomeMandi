"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Rating filter button with a dropdown panel: a horizontal slider line
 * the user drags to pick the minimum rating (0–5). Applies live while
 * dragging. "Any rating" (0) is the default; Clear resets to it.
 * Button shows the chosen limit ("Rating: 4.5+").
 */
export default function RatingRangeFilter({ value, onChange, align = "left" }) {
  const [open, setOpen] = useState(false);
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
  const isDefault = !value || Number(value) === 0;
  const num = Number(value) || 0;
  const label = isDefault ? "Any rating" : `${num.toFixed(1)}+`;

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
        className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-bold transition-colors ${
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
          aria-label="Rating options"
          className={`absolute top-full z-50 mt-2 w-[248px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-ink/10 bg-card p-4 shadow-lift ${
            panelRight ? "right-0" : "left-0"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-extrabold text-ink">Minimum rating</p>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${isDefault ? "bg-ink/5 text-soft" : "bg-accent/10 text-accent"}`}>
              {isDefault ? "Any" : `${num.toFixed(1)} & above`}
            </span>
          </div>

          <input
            type="range"
            min="0"
            max="5"
            step="0.1"
            value={num}
            onChange={(e) => onChange(Number(e.target.value))}
            aria-label="Minimum rating"
            className="mt-4 w-full accent-amber-500"
          />
          <div className="mt-1 flex justify-between text-[10px] font-bold text-soft" aria-hidden>
            <span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span>
          </div>

          <div className="mt-3 flex gap-1.5">
            {[0, 4, 4.5, 4.7, 5].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onChange(v)}
                aria-pressed={num === v}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                  num === v
                    ? "border-accent bg-accent text-onaccent"
                    : "border-ink/15 text-soft hover:border-accent/60 hover:text-ink"
                }`}
              >
                {v === 0 ? "Any" : `${v.toFixed(1)}+`}
              </button>
            ))}
          </div>

          {!isDefault && (
            <button
              type="button"
              onClick={() => onChange(0)}
              className="mt-3 w-full rounded-xl px-3 py-2 text-left text-[13px] font-bold text-accent transition-colors hover:bg-accent/10"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}
