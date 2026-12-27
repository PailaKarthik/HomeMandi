"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { IconCheck } from "@/components/ui/icons";

/** Formal offer card: quiet surface, one accent hairline, serif value. */
export default function OfferCard({ offer, compact = false }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(offer.code);
    } catch {
      /* clipboard unavailable — still show feedback for the demo */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  if (compact) {
    return (
      <div className="relative flex h-[126px] flex-col rounded-[16px] border border-ink/10 bg-card p-3.5">
        <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] rounded-t-[16px] bg-gradient-to-r from-accent to-flame" />
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-display text-[18px] font-semibold italic leading-none text-accent">{offer.value}</p>
            <h3 className="mt-1.5 line-clamp-1 text-[13px] font-bold leading-tight tracking-tight">{offer.title}</h3>
          </div>
          <span className="group/info relative shrink-0">
            <button
              type="button"
              aria-label={`How to apply code ${offer.code}`}
              className="grid h-6 w-6 place-items-center rounded-full border border-ink/15 text-soft transition-colors hover:border-accent/60 hover:text-accent"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5" />
                <path d="M12 8h.01" />
              </svg>
            </button>
            <span
              role="tooltip"
              className="pointer-events-none absolute right-0 top-full z-30 mt-1.5 w-40 rounded-xl bg-ink p-2.5 text-[11px] font-medium leading-relaxed text-canvas opacity-0 shadow-lift transition-opacity duration-200 group-hover/info:opacity-100 group-focus-within/info:opacity-100"
            >
              <span className="mb-0.5 block font-bold">How to apply</span>
              Copy the code and paste it at checkout.
            </span>
          </span>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 rounded-lg border border-dashed border-ink/25 bg-surface px-2.5 py-1.5">
          <span className="truncate text-[11px] font-bold tracking-[0.14em]">{offer.code}</span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={copy}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent"
            aria-label={`Copy code ${offer.code}`}
          >
            {copied ? <IconCheck width={12} height={12} /> : null}
            {copied ? "Copied" : "Copy"}
          </motion.button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-[16px] border border-ink/10 bg-card p-3.5 sm:rounded-[20px] sm:p-7">
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-accent to-flame" />

      <div>
        <p className="font-display text-[22px] font-semibold italic leading-none text-accent sm:text-[28px]">{offer.value}</p>
        <h3 className="mt-2 text-base font-bold leading-snug tracking-tight sm:mt-3.5 sm:text-lg">{offer.title}</h3>
        <p className="pretty mt-1.5 hidden text-[13px] leading-relaxed text-soft sm:mt-2 sm:block sm:text-sm">{offer.desc}</p>
      </div>

      <div className="mt-auto pt-4 sm:pt-6">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-ink/25 bg-surface px-3 py-2.5 sm:px-4 sm:py-3">
          <span className="truncate text-[13px] font-bold tracking-[0.16em] sm:text-sm sm:tracking-[0.18em]">{offer.code}</span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={copy}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent"
            aria-label={`Copy code ${offer.code}`}
          >
            {copied ? <IconCheck width={13} height={13} /> : null}
            {copied ? "Copied" : "Copy"}
          </motion.button>
        </div>
        <p className="mt-2 text-[9px] font-bold uppercase tracking-[0.14em] text-soft sm:mt-3 sm:text-[10px] sm:tracking-[0.16em]">{offer.note}</p>
      </div>
    </div>
  );
}
