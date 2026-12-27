"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { useCart } from "@/providers/CartProvider";
import { useAuth } from "@/providers/AuthProvider";
import { IconArrow, IconMinus, IconPlus, IconShield } from "@/components/ui/icons";
import { formatINR } from "@/lib/domain/format";

/**
 * /cart — your basket. Viewing it needs no login; placing the order
 * (/checkout) is customer-only and guarded there.
 */
export default function CartPage() {
  const { items, count, subtotal, setQty, clear } = useCart();
  const { user } = useAuth();

  if (items.length === 0) {
    return (
      <section className="shell flex min-h-[70vh] flex-col items-center justify-center pb-20 pt-28 text-center">
        <div className="flex flex-col items-center" aria-hidden>
          <div className="mb-1 flex items-end gap-2.5">
            <span className="steam-line" />
            <span className="steam-line" style={{ height: 34, animationDelay: "0.35s" }} />
            <span className="steam-line" style={{ animationDelay: "0.7s" }} />
          </div>
          <div className="h-3 w-36 rounded-full bg-accent" />
          <div className="h-14 w-44 rounded-b-[999px] rounded-t-md bg-gradient-to-b from-gold to-flame/70" />
        </div>
        <h1 className="balance mt-8 text-3xl font-extrabold tracking-tight">Your basket is empty</h1>
        <p className="pretty mt-3 max-w-md text-base leading-relaxed text-soft">
          Your mandi awaits. Add a slow-cooked platter and it will appear here, ready to order.
        </p>
        <Link
          href="/mandis"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 text-base font-extrabold text-onaccent shadow-glow transition-transform hover:scale-[1.03] active:scale-95"
        >
          Browse mandis <IconArrow width={18} height={18} />
        </Link>
      </section>
    );
  }

  return (
    <section className="shell pb-20 pt-24 sm:pt-32">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow"><span aria-hidden className="h-px w-8 bg-accent" /> Your basket</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Almost <em className="font-display font-medium italic text-accent">dinner</em>
          <span className="ml-3 align-middle font-sans text-base font-bold text-soft">
            {count} item{count === 1 ? "" : "s"}
          </span>
        </h1>

        <ul className="mt-8 divide-y divide-ink/10 overflow-hidden rounded-[20px] border border-ink/10 bg-card">
          {items.map((item) => (
            <motion.li
              key={item.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-4 px-5 py-4"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl">
                <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{item.name}</p>
                {item.restaurantName && <p className="truncate text-xs font-semibold text-soft">{item.restaurantName}</p>}
                <p className="mt-0.5 text-sm font-semibold text-soft">{formatINR(item.price * item.qty)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1 rounded-full border border-ink/15 p-1">
                <button
                  type="button"
                  onClick={() => setQty(item.id, item.qty - 1)}
                  aria-label={`Decrease quantity of ${item.name}`}
                  className="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-accent/15 hover:text-accent"
                >
                  <IconMinus width={14} height={14} />
                </button>
                <span className="w-6 text-center text-sm font-extrabold tabular-nums">{item.qty}</span>
                <button
                  type="button"
                  onClick={() => setQty(item.id, item.qty + 1)}
                  aria-label={`Increase quantity of ${item.name}`}
                  className="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-accent/15 hover:text-accent"
                >
                  <IconPlus width={14} height={14} />
                </button>
              </div>
            </motion.li>
          ))}
        </ul>

        <div className="mt-5 rounded-[20px] border border-ink/10 bg-card p-5">
          <div className="space-y-1.5 text-sm font-semibold text-soft">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="text-ink">{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="inline-flex items-center gap-1.5">
                <IconShield width={14} height={14} className="text-accent" /> Steel thali deposit
              </span>
              <span className="text-ink">At checkout</span>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-soft">
            GST, delivery and the refundable thali deposit are calculated per kitchen at checkout — free delivery from ₹299 per order.
          </p>

          <Link
            href="/checkout"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent"
          >
            Place order <IconArrow width={16} height={16} />
          </Link>
          {!user && (
            <p className="mt-3 text-center text-[11px] leading-relaxed text-soft">
              You&apos;ll be asked to log in at checkout. Demo payment — nothing is charged.
            </p>
          )}
          <button
            type="button"
            onClick={clear}
            className="mt-3 w-full text-center text-xs font-bold text-soft underline-offset-4 transition-colors hover:text-red-500 hover:underline"
          >
            Clear basket
          </button>
        </div>

        <Link href="/mandis" className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-accent hover:underline">
          <span aria-hidden>←</span> Add more mandis
        </Link>
      </div>
    </section>
  );
}
