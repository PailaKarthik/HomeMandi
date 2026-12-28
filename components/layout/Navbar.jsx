"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "@/providers/CartProvider";
import { useAuth } from "@/providers/AuthProvider";
import ThemeToggle from "@/components/ui/ThemeToggle";
import HelpButton from "./HelpButton";
import NotificationBell from "./NotificationBell";
import NavbarSearch from "./NavbarSearch";
import { IconBag, IconSearch, LogoMark } from "@/components/ui/icons";
import { normalizeRole, roleHome } from "@/lib/domain/roles";

const STAFF_DASHBOARD_LABEL = {
  admin: "Admin dashboard",
  restaurant: "Restaurant dashboard",
  delivery: "Delivery dashboard",
};

const LINKS = [
  { href: "/mandis", label: "Mandis", match: (p) => p.startsWith("/mandis") },
  { href: "/restaurants", label: "Restaurants", match: (p) => p.startsWith("/restaurants") },
  { href: "/offers", label: "Offers", match: (p) => p.startsWith("/offers") },
];

/** Quiet ghost icon button — no border, no shadow, soft tint on hover. */
const GHOST_BTN =
  "grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-accent/10 hover:text-accent active:scale-95";

export default function Navbar({ stripOffset = false }) {
  const { count } = useCart();
  const { user } = useAuth();
  const pathname = usePathname() || "/";
  const [scrolled, setScrolled] = useState(false);
  const [pastStrip, setPastStrip] = useState(false); // offers strip (32px) scrolled off?
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const flagsRef = useRef({ scrolled: false, pastStrip: false });

  // Instant logo behaviour: already home -> jump straight to top (no slow
  // animated scroll); elsewhere -> fast client navigation home.
  const onLogoClick = (e) => {
    if (pathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
    }
  };

  useEffect(() => {
    // rAF-throttled, and state only changes when a threshold actually
    // flips — scrolling must never re-render or force layout per frame.
    let raf = 0;
    const apply = () => {
      raf = 0;
      const y = window.scrollY;
      const nextScrolled = y > 24;
      const nextPastStrip = y >= 32;
      if (nextScrolled !== flagsRef.current.scrolled) {
        flagsRef.current.scrolled = nextScrolled;
        setScrolled(nextScrolled);
      }
      if (nextPastStrip !== flagsRef.current.pastStrip) {
        flagsRef.current.pastStrip = nextPastStrip;
        setPastStrip(nextPastStrip);
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(apply); };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const role = normalizeRole(user?.role);
  const isStaff = role === "admin" || role === "restaurant" || role === "delivery";
  const staffHome = isStaff ? roleHome(role) : null;
  const isActive = (link) => link.match(pathname);
  const accountActive =
    pathname.startsWith("/account") || pathname.startsWith("/login") || pathname.startsWith("/register");

  return (
    <header
      // Sits flush under the offers strip (zero gap): settled top-2 plus a
      // 24px compositor translate while the 32px strip is visible; glides
      // to top-2 once the strip has scrolled away. Transform only — no
      // layout animation mid-scroll.
      className={`fixed inset-x-0 top-2 z-50 transition-transform duration-300 ${
        stripOffset && !pastStrip ? "translate-y-6" : ""
      }`}
    >
      <div className="shell">
        <motion.div
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className={`flex h-[60px] items-center justify-between gap-3 rounded-full border px-4 pl-2.5 transition-[border-color,box-shadow] duration-300 sm:px-5 ${
            scrolled
              ? "border-ink/10 bg-surface shadow-[0_10px_36px_-16px_rgb(var(--ink)/0.35)]"
              : "border-ink/10 bg-surface"
          }`}
        >
          <Link href="/" prefetch onClick={onLogoClick} className="flex min-w-0 items-center gap-2.5" aria-label="Home Mandi — home">
            <LogoMark size={36} className="shrink-0" />
            <span className="flex items-baseline gap-1.5 whitespace-nowrap text-lg font-extrabold tracking-tight text-ink">
              Home
              <span className="font-display text-[22px] font-semibold italic text-accent">Mandi</span>
            </span>
          </Link>

          {/* Staff see only their own dashboard in the nav — no customer pages, search or cart. */}
          {isStaff ? (
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
              <Link
                href={staffHome}
                aria-current="page"
                className="rounded-full bg-accent/10 px-4 py-2 text-sm font-bold text-accent"
              >
                {STAFF_DASHBOARD_LABEL[role]}
              </Link>
            </nav>
          ) : (
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {LINKS.map((link) => {
              const active = isActive(link);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-4 py-2 text-sm transition-colors ${
                    active
                      ? "bg-accent/10 font-bold text-accent"
                      : "font-semibold text-ink/65 hover:bg-accent/5 hover:text-ink"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          )}

          {/* search — inline pill with live suggestions on md+ screens (guests/customers only) */}
          {!isStaff && (
            <NavbarSearch className="mx-3 hidden min-w-0 flex-1 md:block lg:max-w-md" />
          )}

          <div className="flex shrink-0 items-center gap-2.5">
            {/* search toggle — mobile/tablet */}
            {!isStaff && (
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                aria-label="Toggle search"
                aria-expanded={mobileSearchOpen}
                className={`${GHOST_BTN} md:hidden ${mobileSearchOpen ? "bg-accent/10 text-accent" : ""}`}
              >
                <IconSearch width={19} height={19} />
              </button>
            )}
            <ThemeToggle />
            <NotificationBell />

            {/* Cart — the one highlighted action: solid accent pill (guests/customers only) */}
            {!isStaff && (
            <Link
              href="/checkout"
              aria-label={`Go to checkout, ${count} item${count === 1 ? "" : "s"} in cart`}
              className="relative hidden h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-accent to-flame px-3.5 text-onaccent shadow-[0_8px_20px_-8px_rgb(var(--accent)/0.7)] transition-all hover:brightness-110 active:scale-95 md:flex"
            >
              <IconBag width={18} height={18} />
              <span className="hidden text-sm font-extrabold lg:inline">Cart</span>
              <AnimatePresence>
                {count > 0 && (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 18 }}
                    className="grid h-5 min-w-5 place-items-center rounded-full bg-white/95 px-1 text-[11px] font-extrabold text-flame"
                  >
                    {count}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
            )}

            <HelpButton />

            {user && (
              <Link
                href="/account"
                aria-current={accountActive ? "page" : undefined}
                aria-label="My account"
                className={`hidden items-center gap-2 rounded-full py-1.5 pl-1.5 pr-1.5 transition-colors sm:border sm:pr-3 md:flex ${
                  accountActive
                    ? "border-accent/50 bg-accent/10 text-accent"
                    : "border-transparent text-ink hover:bg-accent/5 sm:border-ink/10"
                }`}
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-xs font-extrabold text-onaccent" aria-hidden>
                  {(user.name || "D").charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-[110px] truncate text-sm font-bold xl:block">{user.name}</span>
              </Link>
            )}
          </div>
        </motion.div>

        {/* search row — mobile/tablet, expands under the pill */}
        <AnimatePresence>
          {mobileSearchOpen && !isStaff && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 md:hidden"
            >
              <NavbarSearch autoFocus onSubmitted={() => setMobileSearchOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
