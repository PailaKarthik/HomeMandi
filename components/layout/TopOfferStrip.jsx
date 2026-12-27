"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { IconCheck, IconChevronLeft, IconChevronRight } from "@/components/ui/icons";

const AUTO_MS = 4000;

/**
 * Slim offers strip at the very top of the page (like the promo bars in
 * food apps). NOT fixed — it scrolls away with the page; the navbar
 * glides up to sit at the top once it has scrolled off. Auto-rotates
 * through live coupons with side prev/next buttons; tapping the offer
 * copies its code. Pauses on hover/touch, when the tab is hidden, and
 * under prefers-reduced-motion.
 */
export default function TopOfferStrip({ offers }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const count = offers?.length || 0;
  const go = useCallback(
    (next) => setIndex(((next % count) + count) % count),
    [count]
  );

  useEffect(() => {
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (paused || reduceMotion || count < 2) return;
    const onVis = () => { if (document.hidden) return; };
    const t = setInterval(() => { if (!document.hidden) go(index + 1); }, AUTO_MS);
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [index, paused, reduceMotion, count, go]);

  if (!count) return null;
  const offer = offers[index];

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(offer.code);
    } catch {
      /* clipboard unavailable — still show feedback */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const sideBtn =
    "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[#fff0dc]/60 transition-all hover:bg-white/10 hover:text-[#fff0dc] active:scale-90";

  return (
    <div
      className="relative z-40 flex h-8 items-center gap-1 bg-[#1d1206] px-2 text-[#fff0dc]/85 sm:px-3"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <button type="button" onClick={() => go(index - 1)} aria-label="Previous offer" className={sideBtn}>
        <IconChevronLeft width={16} height={16} />
      </button>

      <button
        type="button"
        onClick={copyCode}
        aria-label={`Copy coupon code ${offer.code}`}
        className="relative min-w-0 flex-1 overflow-hidden text-center text-[11px] font-semibold leading-none"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={copied ? "copied" : offer.code}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="flex items-center justify-center gap-1.5 truncate"
          >
            {copied ? (
              <>
                <IconCheck width={13} height={13} /> Copied {offer.code}
              </>
            ) : (
              <>
                <span className="truncate">
                  <span className="font-bold text-[#f5b25e]">{offer.value}</span> · {offer.title || offer.desc}
                  <span className="hidden opacity-55 sm:inline"> · {offer.code} · Tap to copy</span>
                </span>
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </button>

      <button type="button" onClick={() => go(index + 1)} aria-label="Next offer" className={sideBtn}>
        <IconChevronRight width={16} height={16} />
      </button>
    </div>
  );
}
