"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { IconX } from "@/components/ui/icons";

const SECTIONS = [
  {
    title: "Cancellation & refunds",
    body: "You can cancel a demo order any time before it is confirmed by the kitchen. Amounts paid with demo UPI/card methods are notionally refunded to the source within 2–4 demo days. Cash-on-delivery orders simply get cancelled — nothing is charged.",
  },
  {
    title: "Delivery & timings",
    body: "Kitchens prepare and dispatch in the time shown on the menu (usually 30–45 minutes). Timings are indicative in this demo and no real delivery partner is connected.",
  },
  {
    title: "Steel thali returns",
    body: "Every order carries a refundable steel-thali deposit. Hand the thali back to the delivery partner on your next order or at pickup — good-condition returns earn the full deposit back, damaged or missing thalis are charged accordingly.",
  },
  {
    title: "Offers & coupons",
    body: "Copy a code from the Offers page and paste it at checkout. One code per order, demo codes only — no real money moves anywhere in this demo.",
  },
  {
    title: "Demo accounts & data",
    body: "Logins, baskets and orders in this demo live only in your own browser (local storage). Nothing is sent to a server, and clearing browser data resets everything.",
  },
  {
    title: "Need help?",
    body: "This is a front-end demo, so support is illustrative: reach the (fictional) Home Mandi care team at care@homemandi.demo, 10am–10pm, every day.",
  },
];

/** Mobile-only Help button in the header — opens a dummy policies panel. */
export default function HelpButton() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Help and policies"
        className="grid h-10 w-10 place-items-center rounded-full border border-ink/15 bg-surface/70 text-sm font-extrabold text-ink backdrop-blur transition-colors hover:border-accent/60 hover:text-accent md:hidden"
      >
        ?
      </button>

      {mounted &&
        createPortal(
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Help and policies"
          >
            <motion.div
              initial={{ y: 48, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 48, opacity: 0 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[86dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-ink/10 bg-surface p-6 shadow-lift sm:rounded-[24px]"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight">Help &amp; policies</h2>
                  <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-soft">Demo information</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close help"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink/15 transition-colors hover:border-accent/60 hover:text-accent"
                >
                  <IconX width={16} height={16} />
                </button>
              </div>

              <div className="mt-5 space-y-5">
                {SECTIONS.map((s) => (
                  <section key={s.title}>
                    <h3 className="text-sm font-extrabold tracking-tight">{s.title}</h3>
                    <p className="pretty mt-1 text-sm leading-relaxed text-soft">{s.body}</p>
                  </section>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
      )}
    </>
  );
}
