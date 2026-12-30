
"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { IconX } from "@/components/ui/icons";

const SECTIONS = [
  {
    title: "Cancelling an order",
    body: "You can cancel an order while it is in the placed or confirmed stage. Open your Orders page and use the cancellation option when available. Once the restaurant starts preparing the order, cancellation may no longer be possible.",
  },
  {
    title: "Delivery and tracking",
    body: "Each restaurant shows its delivery time. On the Orders page you can follow your order: placed, preparing, on the way, delivered. You also receive an in-app notification for every update.",
  },
  {
    title: "Steel thali deposit",
    body: "A steel thali is optional. If you choose to add one at checkout, a refundable ₹99 deposit is added separately to your bill. If you don't select it, you won't be charged this deposit. Please return the thali to the delivery partner.",
  },
  {
    title: "Payments",
    body: "Payments are currently in demo mode. UPI and card details entered at checkout are not used to charge real money. Cash on delivery is also available; pay when your food is delivered.",
  },
  {
    title: "Coupons",
    body: "Copy a coupon code from the Offers page and paste it at checkout. One code can be used per order. Each offer shows its terms, such as minimum order value and maximum discount.",
  },
  {
    title: "Reviews",
    body: "After delivery, you can review the restaurant and each dish you received (1–5 stars). One review per restaurant and one per dish. You can edit or delete your own reviews.",
  },
  {
    title: "Account and cart",
    body: "Your account, addresses and orders are saved on the server. You can browse and add items to your cart without signing in. Your cart is saved only in this browser until you place the order. Prices are checked again at checkout.",
  },
  {
    title: "Become a partner",
    body: "From your account page, apply to register a restaurant or register for delivery. Our team reviews each application. On approval, your account role is updated.",
  },
  {
    title: "Report an issue",
    body: "Sign in and open Report an issue from your account page. You can select the related order, describe the problem and track your support request. Our support team can send a response that appears in your complaint history.",
  },
];

function HelpAccordion() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="mt-5 space-y-2.5">
      {SECTIONS.map((s, i) => {
        const open = openIndex === i;

        return (
          <div
            key={s.title}
            className={`rounded-2xl border ${
              open
                ? "border-accent/40 bg-accent/5"
                : "border-ink/10 bg-card"
            }`}
          >
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenIndex(open ? -1 : i)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span className="text-sm font-extrabold tracking-tight">
                {s.title}
              </span>

              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                className={`shrink-0 text-accent transition-transform ${
                  open ? "rotate-180" : ""
                }`}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {open && (
              <p className="anim-fade px-4 pb-3.5 text-[13px] leading-relaxed text-soft">
                {s.body}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function HelpDialog({ open, onClose }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="anim-fade fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Help & Support"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="anim-sheet max-h-[86dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-ink/10 bg-surface p-5 shadow-lift sm:rounded-[24px] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-extrabold tracking-tight">
            Help & Support
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close help"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink/15 transition hover:border-accent/60 hover:text-accent"
          >
            <IconX width={16} height={16} />
          </button>
        </div>

        <HelpAccordion />
      </div>
    </div>,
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
        aria-label="Help & Support"
        className="inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-ink/10 bg-card px-4 text-sm font-bold text-soft transition hover:border-accent/40 hover:bg-accent/10 hover:text-accent active:scale-95"
      >
        Help & Support
      </button>

      <HelpDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
