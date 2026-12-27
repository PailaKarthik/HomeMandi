"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { IconX } from "@/components/ui/icons";

const SECTIONS = [
  {
    title: "Cancellation & refunds",
    body: "Until the kitchen confirms your order (placed → confirmed), you can cancel any time from Your Orders; the kitchen can cancel while preparing, and support can cancel until pickup. UPI/card orders marked paid show as refunded on cancellation. Cash-on-delivery is only charged when your food reaches you.",
  },
  {
    title: "Delivery & timings",
    body: "Each kitchen prepares within the window shown on its menu. Your order status — confirmed, preparing, ready, picked up, delivered — updates live on the Orders page, and every change also lands in your notifications bell.",
  },
  {
    title: "Steel thali returns",
    body: "Every order carries a refundable steel-thali deposit, charged per kitchen at checkout. Hand the thali back to the delivery partner on your next order or at pickup — good-condition returns earn the full deposit back, damaged or missing thalis are charged accordingly.",
  },
  {
    title: "Offers & coupons",
    body: "Copy a code from the Offers page and paste it at checkout. One code per order; percent codes respect their maximum discount and minimum-order rules shown on each offer.",
  },
  {
    title: "Accounts & your data",
    body: "Accounts, menus and orders are stored securely on the server. Your basket lives in this browser until checkout, where prices are always re-checked against the live menu before your order is placed.",
  },
  {
    title: "Reviews",
    body: "After a delivery completes, you can leave a text review with a star rating on that kitchen's page. One review per customer per kitchen — you can edit or delete your own any time.",
  },
];

/** Mobile-only Help button in the header — opens the policies panel. */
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
        className="grid h-10 w-10 place-items-center rounded-full border border-ink/15 bg-card/60 text-sm font-extrabold text-accent transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-glow active:translate-y-0 active:scale-90 md:hidden"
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
                  <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-soft">Policies &amp; help</p>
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
