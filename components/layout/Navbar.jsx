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

const LINKS = [
  { href: "/mandis", label: "Mandis", match: (p) => p.startsWith("/mandis") },
  { href: "/restaurants", label: "Restaurants", match: (p) => p.startsWith("/restaurants") },
  { href: "/offers", label: "Offers", match: (p) => p.startsWith("/offers") },
  { href: "/partner", label: "Partner", match: (p) => p.startsWith("/partner") },
];

export default function Navbar({ stripOffset = false }) {
  const { count } = useCart();
  const { user } = useAuth();
  const pathname = usePathname() || "/";
  const [scrolled, setScrolled] = useState(false);
  const [pastStrip, setPastStrip] = useState(false); // offers strip (32px) scrolled off?
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const progressRef = useRef(null); // scroll-progress hairline (mutated directly — no re-render per scroll frame)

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
    // Scroll work is kept off the hot path so scrolling never re-renders
    // or forces layout per frame (that read as the whole UI shaking):
    // - booleans only setState when they actually flip (tracked in refs)
    // - the handler is rAF-throttled (at most once per frame)
    // - the progress bar uses a cached page height, recomputed only on
    //   resize/load — never a scrollHeight read per scroll frame
    const flags = { scrolled: false, pastStrip: false };
    let maxScroll = 0;
    let measureTries = 0;
    let raf = 0;

    const measure = () => {
      maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    };

    const apply = () => {
      raf = 0;
      // The first measure can run before the page reaches full height
      // (and `load` may already have fired): retry for a bounded number
      // of frames until a real height is known, then never read again
      // except on resize/load.
      if (maxScroll <= 0 && measureTries < 120) { measure(); measureTries++; }
      const y = window.scrollY;
      const nextScrolled = y > 24;
      const nextPastStrip = y >= 32;
      if (nextScrolled !== flags.scrolled) { flags.scrolled = nextScrolled; setScrolled(nextScrolled); }
      if (nextPastStrip !== flags.pastStrip) { flags.pastStrip = nextPastStrip; setPastStrip(nextPastStrip); }
      const el = progressRef.current;
      if (el) el.style.transform = `scaleX(${maxScroll > 0 ? Math.min(1, y / maxScroll) : 0})`;
    };

    const onScroll = () => { if (!raf) raf = requestAnimationFrame(apply); };

    measure();
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      window.removeEventListener("load", measure);
    };
  }, []);

  // Shared cool-glassy icon button: gentle lift + accent glow on hover.
  const iconBtn =
    "relative grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/15 bg-card/60 text-ink transition-[border-color,color,box-shadow,transform] duration-200 hover:border-accent/60 hover:text-accent hover:shadow-glow active:scale-90";

  const isActive = (link) => link.match(pathname);
  const accountActive =
    pathname.startsWith("/account") || pathname.startsWith("/login") || pathname.startsWith("/register");

  return (
    <header
      // Glide via transform (compositor-only) instead of animating the
      // `top` layout property mid-scroll. Settled position is top-2/3;
      // the 32px strip offset is added as a translate while it's visible.
      style={{ transform: stripOffset && !pastStrip ? "translateY(32px)" : "translateY(0px)" }}
      className="fixed inset-x-0 top-2 z-50 transition-transform duration-300 [will-change:transform] sm:top-3"
    >
      <div className="shell">
        <motion.div
          initial={{ y: -70, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          style={{
            // Gradient hairline border (accent -> flame -> gold); brightens once scrolled.
            backgroundImage: `linear-gradient(135deg, rgb(var(--surface) / 0.95), rgb(var(--card) / 0.88)) , linear-gradient(90deg, rgb(var(--accent) / ${scrolled ? 0.65 : 0.3}), rgb(var(--flame) / ${scrolled ? 0.5 : 0.22}), rgb(var(--gold) / ${scrolled ? 0.55 : 0.25}))`,
            backgroundOrigin: "border-box",
            backgroundClip: "padding-box, border-box",
          }}
          className={`relative flex h-[60px] items-center justify-between gap-2 rounded-full border border-transparent px-3 pl-2 transition-[box-shadow] duration-500 sm:px-4 ${
            scrolled
              ? "shadow-[0_18px_45px_-18px_rgb(var(--ink)/0.45),0_6px_22px_-8px_rgb(var(--accent)/0.4)]"
              : "shadow-[0_10px_30px_-18px_rgb(var(--ink)/0.35)]"
          }`}
        >
          {/* scroll-progress hairline along the pill's lower edge */}
          <span aria-hidden className="pointer-events-none absolute inset-x-6 bottom-[3px] h-[2px] overflow-hidden rounded-full bg-ink/5 sm:inset-x-8">
            <span
              ref={progressRef}
              className="block h-full w-full origin-left rounded-full bg-gradient-to-r from-accent via-flame to-gold"
              style={{ transform: "scaleX(0)" }}
            />
          </span>
          <Link href="/" prefetch onClick={onLogoClick} className="group flex min-w-0 items-center gap-2.5" aria-label="Home Mandi — home">
            <span className="shrink-0 drop-shadow-[0_4px_12px_rgb(var(--accent)/0.45)]">
              <LogoMark size={38} />
            </span>
            <span className="flex items-baseline gap-1.5 whitespace-nowrap text-lg font-extrabold tracking-tight">
              Home
              <span className="bg-gradient-to-r from-accent to-flame bg-clip-text font-display text-[22px] font-semibold italic text-transparent">Mandi</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {LINKS.map((link) => {
              const active = isActive(link);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative rounded-full px-4 py-2 text-sm transition-colors duration-200 ${
                    active ? "font-extrabold text-accent" : "font-semibold text-ink/70 hover:bg-accent/5 hover:text-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      aria-hidden
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-accent/15 via-accent/10 to-flame/15 ring-1 ring-accent/30"
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* search — inline pill with live suggestions on md+ screens */}
          <NavbarSearch className="mx-2 hidden min-w-0 flex-1 md:block lg:max-w-md" />

          <div className="flex shrink-0 items-center gap-2">
            {/* search toggle — mobile/tablet */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
              aria-expanded={mobileSearchOpen}
              className={`${iconBtn} md:hidden ${
                mobileSearchOpen ? "border-accent/60 bg-accent/10 text-accent shadow-glow" : ""
              }`}
            >
              <IconSearch width={18} height={18} />
            </button>
            <ThemeToggle />
            <NotificationBell />

            <Link
              href="/cart"
              aria-label={`View basket, ${count} item${count === 1 ? "" : "s"}`}
              className={`${iconBtn} group hidden md:grid`}
            >
              <IconBag width={18} height={18} />
              <AnimatePresence>
                {count > 0 && (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 18 }}
                    className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-gradient-to-br from-accent to-flame px-1 text-[11px] font-extrabold text-onaccent shadow-glow ring-2 ring-surface"
                  >
                    {count}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>

            <HelpButton />

            {user && (
              <Link
                href="/account"
                aria-current={accountActive ? "page" : undefined}
                className={`group hidden items-center gap-2 rounded-full py-1.5 pl-1.5 pr-1.5 transition-[border-color,background-color,box-shadow] duration-200 hover:shadow-glow sm:border sm:pr-3 md:flex ${
                  accountActive ? "sm:border-accent/60 sm:bg-accent/10" : "sm:border-ink/15 sm:bg-card/60 sm:hover:border-accent/60"
                }`}
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-accent to-flame text-xs font-extrabold text-onaccent shadow-glow" aria-hidden>
                  {(user.name || "D").charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-[110px] truncate text-sm font-bold xl:block">{user.name}</span>
              </Link>
            )}
          </div>
        </motion.div>

        {/* search row — mobile/tablet, expands under the pill */}
        <AnimatePresence>
          {mobileSearchOpen && (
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
