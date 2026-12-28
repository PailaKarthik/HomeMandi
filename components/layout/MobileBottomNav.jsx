"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useCart } from "@/providers/CartProvider";
import { useAuth } from "@/providers/AuthProvider";
import { IconBag, IconBike, IconHome, IconShield, IconStore, IconUser, IconUtensils } from "@/components/ui/icons";
import { normalizeRole } from "@/lib/domain/roles";

// Offers and Partner live in the profile (Account) section — not in this bar.
const ITEMS = [
  { href: "/", label: "Home", Icon: IconHome, match: (p) => p === "/" },
  { href: "/mandis", label: "Mandis", Icon: IconUtensils, match: (p) => p.startsWith("/mandis") },
  null, // cart sits in the middle, raised
  { href: "/restaurants", label: "Restaurants", Icon: IconStore, match: (p) => p.startsWith("/restaurants") },
  { href: "/account", label: "Account", Icon: IconUser, match: (p) => p.startsWith("/account") || p.startsWith("/login") || p.startsWith("/register") },
];

/**
 * Mobile-only floating dock. The cart is a raised accent button in the
 * centre (thumb-friendly, modern app-style), everything else is a clean
 * icon+label tab with an active pill.
 */
const ADMIN_ITEMS = [
  { href: "/overview", label: "Overview", Icon: IconHome, match: (p) => p === "/overview" },
  { href: "/admin/restaurants", label: "Restaurants", Icon: IconStore, match: (p) => p.startsWith("/admin/restaurants") },
  null, // delivery requests sit in the middle, raised
  { href: "/admin/complaints", label: "Complaints", Icon: IconShield, match: (p) => p.startsWith("/admin/complaints") },
  { href: "/account", label: "Account", Icon: IconUser, match: (p) => p.startsWith("/account") },
];

export default function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const { count } = useCart();
  const { user } = useAuth();
  const role = normalizeRole(user?.role);
  // Restaurant/delivery staff: a minimal dock with only their dashboard
  // ("/" is their home) and Account (profile / log out) — no customer tabs.
  if (role === "restaurant" || role === "delivery") {
    const staffItems = [
      { href: "/", label: "Dashboard", Icon: IconHome, match: (p) => p === "/" || p.startsWith("/dashboard") },
      { href: "/account", label: "Account", Icon: IconUser, match: (p) => p.startsWith("/account") },
    ];
    return (
      <div
        className="fixed inset-x-3 bottom-3 z-40 md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <nav
          aria-label="Staff quick actions"
          className="grid grid-cols-2 items-end rounded-[28px] border border-ink/10 bg-surface px-2 pb-2 pt-2 shadow-lift"
        >
          {staffItems.map((item) => {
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
  const isAdmin = role === "admin";
  const items = isAdmin ? ADMIN_ITEMS : ITEMS;

  return (
    <div
      className="fixed inset-x-3 bottom-3 z-40 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <nav
        aria-label="Mobile quick actions"
        className="grid grid-cols-5 items-end rounded-[28px] border border-ink/10 bg-surface px-2 pb-2 pt-2 shadow-lift"
      >
        {items.map((item, i) => {
          if (!item) {
            return isAdmin ? (
              <div key="admin-center" className="flex justify-center">
                <Link
                  href="/admin/delivery-requests"
                  aria-label="Delivery requests"
                  aria-current={pathname.startsWith("/admin/delivery-requests") ? "page" : undefined}
                  className="relative -mt-8 grid h-14 w-14 place-items-center rounded-full border-4 border-canvas bg-accent text-onaccent shadow-glow transition-transform active:scale-90"
                >
                  <IconBike width={22} height={22} />
                </Link>
              </div>
            ) : (
              <div key="cart" className="flex justify-center">
                <Link
                  href="/checkout"
                  aria-label={`Go to checkout, ${count} item${count === 1 ? "" : "s"} in cart`}
                  aria-current={pathname.startsWith("/checkout") ? "page" : undefined}
                  className="relative -mt-8 grid h-14 w-14 place-items-center rounded-full border-4 border-canvas bg-accent text-onaccent shadow-glow transition-transform active:scale-90"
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
                </Link>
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
