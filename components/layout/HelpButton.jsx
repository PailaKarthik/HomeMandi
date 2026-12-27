"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { IconX } from "@/components/ui/icons";

const SECTIONS = [
  {
    title: "Cancelling your order",
    body: "You can cancel your order any time before the restaurant confirms it. Go to Your Orders to cancel. If you paid online, you will see a refund. Cash on delivery is paid only when your food reaches you.",
  },
  {
    title: "Delivery",
    body: "Each restaurant shows its delivery time on the menu page. You can track your order live on the Orders page: confirmed, preparing, ready, picked up, and delivered. You will also get a notification for every update.",
  },
  {
    title: "Steel thali deposit",
    body: "Every order has a ₹99 steel thali deposit (per restaurant). It is fully refundable. Return the thali in good condition to the delivery person on your next order or at pickup to get your deposit back.",
  },
  {
    title: "Coupons",
    body: "Copy a coupon code from the Offers page and paste it at checkout. You can use one code per order. Each offer shows its rules (maximum discount and minimum order value).",
  },
  {
    title: "Your account and cart",
    body: "Your account, menus and orders are saved securely on the server. Your cart stays in this browser until you place the order. At checkout, prices are checked again against the live menu.",
  },
  {
    title: "Reviews",
    body: "After your order is delivered, you can rate the restaurant (1 to 5 stars) and write a short review on its page. You can save only one review per restaurant, but you can edit or delete it any time.",
  },
];

/** Mobile-only Help button in the header — opens the policies panel. */
/** Q&A accordion body — one question open at a time. */
function HelpAccordion() {
  const [openIndex, setOpenIndex] = useState(0);
  return (
    <div className="mt-5 space-y-2.5">
      {SECTIONS.map((s, i) => {
        const open = openIndex === i;
        return (
          <div key={s.title} className={`overflow-hidden rounded-2xl border transition-colors ${open ? "border-accent/40 bg-accent/5" : "border-ink/10 bg-card"}`}>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenIndex(open ? -1 : i)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
            >
              <span className="text-sm font-extrabold tracking-tight">{s.title}</span>
              <svg
                width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden
                className={`shrink-0 text-accent transition-transform duration-300 ${open ? "rotate-180" : ""}`}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <p className="pretty px-4 pb-4 text-sm leading-relaxed text-soft">{s.body}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

/** Help dialog (Q&A dropdowns) — used by the navbar ? button and My Account. */
export function HelpDialog({ open, onClose }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-6"
          onClick={onClose}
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
                <h2 className="text-xl font-extrabold tracking-tight">Help</h2>
                <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-soft">Questions &amp; answers</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close help"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink/15 transition-colors hover:border-accent/60 hover:text-accent"
              >
                <IconX width={16} height={16} />
              </button>
            </div>
            <HelpAccordion />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export default function HelpButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Help and policies"
        className="grid h-10 w-10 place-items-center rounded-full text-base font-extrabold text-soft transition-all hover:bg-accent/10 hover:text-accent active:scale-95 md:hidden"
      >
        ?
      </button>
      <HelpDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
