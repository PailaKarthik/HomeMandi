"use client";

import { useEffect, useRef, useState } from "react";
import { IconCheck } from "./icons";

/**
 * A real filter button: shows the current choice ("Price: Any price"),
 * click opens a dropdown of options; picking one applies it instantly
 * and closes. Non-default selections are highlighted; the panel has a
 * Clear action that resets this filter to its default.
 * Closes on outside click or Escape.
 */
export default function FilterSelect({ label, value, options, onChange, defaultValue, align = "left" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = options.find((o) => o.value === value) || options[0];
  const isDefault = value === defaultValue;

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

  const pick = (v) => {
    onChange(v);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label} filter`}
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-bold transition-colors ${
          isDefault
            ? "border-ink/15 bg-card text-ink hover:border-accent/60"
            : "border-accent bg-accent/10 text-accent"
        }`}
      >
        <span>
          {label}: <span className={isDefault ? "text-soft" : ""}>{selected?.label}</span>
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
          role="listbox"
          aria-label={`${label} options`}
          className={`absolute top-full z-40 mt-2 min-w-[190px] max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-2xl border border-ink/10 bg-card p-1.5 shadow-lift ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div role="group" aria-label={label}>
            {options.map((o) => {
              const active = o.value === value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => pick(o.value)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${
                    active ? "bg-accent/10 font-extrabold text-accent" : "font-semibold text-ink hover:bg-accent/5"
                  }`}
                >
                  <span>{o.label}</span>
                  {active && <IconCheck width={15} height={15} />}
                </button>
              );
            })}
          </div>
          {!isDefault && (
            <div className="mt-1 border-t border-ink/10 pt-1.5">
              <button
                type="button"
                onClick={() => pick(defaultValue)}
                className="w-full rounded-xl px-3 py-2 text-left text-[13px] font-bold text-accent transition-colors hover:bg-accent/10"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
