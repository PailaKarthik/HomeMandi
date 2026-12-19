"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useCart } from "./CartProvider";
import { IconBag, IconHome, IconStore, IconUser, IconUtensils } from "./icons";

// Offers and Partner live in the profile (Account) section — not in this bar.
const ITEMS = [
  { href: "/", label: "Home", Icon: IconHome, match: (p) => p === "/" },
  { href: "/mandis", label: "Mandis", Icon: IconUtensils, match: (p) => p.startsWith("/mandis") },
  null, // basket sits in the middle, raised
  { href: "/restaurants", label: "Restaurants", Icon: IconStore, match: (p) => p.startsWith("/restaurants") },
  { href: "/account", label: "Account", Icon: IconUser, match: (p) => p.startsWith("/account") || p.startsWith("/login") || p.startsWith("/register") },
];

/**
 * Mobile-only floating dock. The basket is a raised accent button in the
 * centre (thumb-friendly, modern app-style), everything else is a clean
 * icon+label tab with an active pill.
 */
export default function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const { count, openCart } = useCart();
  const dockRef = useRef(null);

  // Pin the dock to the *visual* viewport bottom. On real phones the
  // browser chrome showing/hiding (e.g. scrolling back to top on the way
  // to Home) resizes the visual viewport; a plain fixed element then
  // appears to jump. Measuring the dock against the visual viewport and
  // compensating keeps it visually glued in place — and is a no-op on
  // browsers that already track the visual viewport.
  useEffect(() => {
    const vv = window.visualViewport;
    const el = dockRef.current;
    if (!vv || !el) return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = "";
        const bottom = el.getBoundingClientRect().bottom;
        const target = vv.offsetTop + vv.height - 12;
        const dy = bottom - target;
        el.style.transform = dy > 0.5 ? `translate3d(0, ${-dy}px, 0)` : "";
      });
    };
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    update();
    return () => {
      cancelAnimationFrame(raf);
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      el.style.transform = "";
    };
  }, []);

  return (
    <div
      ref={dockRef}
      className="fixed inset-x-3 bottom-3 z-40 [contain:layout_paint] [transform:none] md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <nav
        aria-label="Mobile quick actions"
        className="grid grid-cols-5 items-end rounded-[28px] border border-ink/10 bg-surface px-2 pb-2 pt-2 shadow-lift"
      >
        {ITEMS.map((item, i) => {
          if (!item) {
            return (
              <div key="basket" className="flex justify-center">
                <motion.button
                  type="button"
                  onClick={openCart}
                  whileTap={{ scale: 0.9 }}
                  aria-label={`Open basket, ${count} item${count === 1 ? "" : "s"}`}
                  className="relative -mt-8 grid h-14 w-14 place-items-center rounded-full border-4 border-canvas bg-accent text-onaccent shadow-glow"
                >
                  <IconBag width={22} height={22} />
                  {count > 0 && (
                    <motion.span
                      key={count}
                      initial={{ scale: 0.4 }}
                      animate={{ scale: 1 }}
                      className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-flame px-1 text-[11px] font-extrabold text-white"
                    >
                      {count}
                    </motion.span>
                  )}
                </motion.button>
              </div>
            );
          }
          const active = item.match(pathname);
          const { Icon } = item;
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-2xl px-1 py-1.5 text-[10px] font-bold transition-colors ${
                active ? "text-accent" : "text-soft hover:text-ink"
              }`}
            >
              <span className={`grid place-items-center rounded-full px-3 py-1 ${active ? "bg-accent/15" : ""}`}>
                <Icon width={20} height={20} />
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
