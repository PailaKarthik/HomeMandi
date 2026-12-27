"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "@/providers/CartProvider";
import { IconMinus, IconPlus, IconShield, IconX } from "@/components/ui/icons";
import { formatINR } from "@/lib/domain/format";

/** Slide-in demo basket. Checkout itself is the dummy-payment page. */
export default function CartDrawer() {
  const { items, count, subtotal, setQty, isOpen, closeCart } = useCart();
  const deposit = items.length > 0 ? 99 : 0;

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && closeCart();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, closeCart]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm"
            aria-hidden
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
            className="fixed right-0 top-0 z-[90] flex h-dvh w-full max-w-md flex-col bg-surface shadow-lift"
            role="dialog"
            aria-label="Your basket"
          >
            <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
              <h2 className="text-lg font-extrabold tracking-tight">
                Your basket{" "}
                <span className="ml-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-extrabold text-accent">
                  {count}
                </span>
              </h2>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close basket"
                className="grid h-9 w-9 place-items-center rounded-full border border-ink/15 text-ink transition-colors hover:border-accent/60 hover:text-accent"
              >
                <IconX width={17} height={17} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <div className="flex flex-col items-center">
                  <div className="mb-1 flex items-end gap-2">
                    <span className="steam-line" />
                    <span className="steam-line" style={{ animationDelay: "0.4s", height: 32 }} />
                    <span className="steam-line" style={{ animationDelay: "0.8s" }} />
                  </div>
                  <div className="h-2.5 w-28 rounded-full bg-accent" />
                  <div className="h-11 w-36 rounded-b-[999px] rounded-t-md bg-gradient-to-b from-gold to-flame/70" />
                </div>
                <p className="text-lg font-bold">Your basket is empty</p>
                <p className="pretty max-w-[280px] text-sm leading-relaxed text-soft">
                  Your mandi awaits. Add a slow-cooked platter and it will appear here.
                </p>
                <Link
                  href="/mandis"
                  onClick={closeCart}
                  className="mt-2 rounded-full bg-accent px-6 py-3 text-sm font-bold text-onaccent shadow-glow transition-transform hover:scale-[1.03] active:scale-95"
                >
                  Browse mandis
                </Link>
              </div>
            ) : (
              <>
                <ul data-lenis-prevent className="flex-1 divide-y divide-ink/10 overflow-y-auto px-6">
                  {items.map((item) => (
                    <motion.li
                      key={item.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-4 py-4"
                    >
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl">
                        <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{item.name}</p>
                        <p className="mt-0.5 text-sm font-semibold text-soft">{formatINR(item.price * item.qty)}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1 rounded-full border border-ink/15 p-1">
                        <button
                          type="button"
                          onClick={() => setQty(item.id, item.qty - 1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="grid h-7 w-7 place-items-center rounded-full transition-colors hover:bg-accent/15 hover:text-accent"
                        >
                          <IconMinus width={14} height={14} />
                        </button>
                        <span className="w-6 text-center text-sm font-extrabold tabular-nums">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => setQty(item.id, item.qty + 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="grid h-7 w-7 place-items-center rounded-full transition-colors hover:bg-accent/15 hover:text-accent"
                        >
                          <IconPlus width={14} height={14} />
                        </button>
                      </div>
                    </motion.li>
                  ))}
                </ul>

                <div className="border-t border-ink/10 px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                  <div className="space-y-1.5 text-sm font-semibold text-soft">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="text-ink">{formatINR(subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="inline-flex items-center gap-1.5">
                        <IconShield width={14} height={14} className="text-accent" /> Steel thali deposit (refundable)
                      </span>
                      <span className="text-ink">{formatINR(deposit)}</span>
                    </div>
                    <div className="flex justify-between border-t border-dashed border-ink/15 pt-2 text-base font-extrabold text-ink">
                      <span>Total due at delivery</span>
                      <span>{formatINR(subtotal + deposit)}</span>
                    </div>
                  </div>

                  <Link
                    href="/checkout"
                    onClick={closeCart}
                    className="mt-4 flex w-full items-center justify-center rounded-full bg-ink px-5 py-3.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent"
                  >
                    Proceed to checkout
                  </Link>
                  <p className="mt-3 text-center text-[11px] leading-relaxed text-soft">
                    Demo checkout — dummy payment, nothing is sent anywhere.
                  </p>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
