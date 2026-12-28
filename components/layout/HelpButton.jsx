"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { IconX } from "@/components/ui/icons";

const SECTIONS = [
  {
    title: "Cancelling your order",
    body: "Order cancellation is not available in the app yet. The Cancel button on the Orders page is shown as coming soon. If an order went wrong, use Report an issue from your account page and our team will look into it.",
  },
  {
    title: "Delivery and order tracking",
    body: "Each restaurant shows its delivery time on its page. On the Orders page you can follow every order step by step: placed, preparing, on the way, and delivered. You also get an in-app notification for every order update.",
  },
  {
    title: "Steel thali deposit",
    body: "Every order includes a ₹99 steel thali deposit, shown separately on your bill. The deposit is fully refundable. The app does not track thali returns yet — hand the thali back to the delivery partner with your order number handy.",
  },
  {
    title: "Payments",
    body: "Payments in Home Mandi are a demo right now. Any UPI id, card number, expiry and CVV entered at checkout is accepted and nothing is charged. Cash on delivery is also available and is paid only when your food reaches you.",
  },
  {
    title: "Coupons",
    body: "Copy a coupon code from the Offers page and paste it at checkout. You can use one code per order. Each offer shows its rules (minimum order value and maximum discount), and the server checks the code again when you place the order.",
  },
  {
    title: "Reviews",
    body: "After an order is delivered, you can rate the restaurant and also rate individual dishes you received (1 to 5 stars, with a short written review). You can save one review per restaurant and one per dish, and you can edit or delete your own reviews any time.",
  },
  {
    title: "Your account and cart",
    body: "Your account, saved addresses and orders are saved on the server. Your cart stays only in this browser until you place the order, so it clears when the browser storage is cleared. At checkout, prices are checked again against the live menu.",
  },
  {
    title: "Become a restaurant or delivery partner",
    body: "From your account page you can apply to register your restaurant or register for delivery. Our admin team reviews each request separately. If a restaurant request is approved, a live restaurant is created and your account gets the restaurant role. If a delivery request is approved, your account gets the delivery role.",
  },
  {
    title: "Report an issue",
    body: "Use Report an issue on your account page to tell us what went wrong — for example a wrong or late order. Our team sees it in the admin panel under User complaints and marks it resolved after checking.",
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
