"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "@/providers/CartProvider";
import { useAuth } from "@/providers/AuthProvider";
import ThemeToggle from "@/components/ui/ThemeToggle";
import HelpButton from "./HelpButton";
import NotificationBell from "./NotificationBell";
import { IconBag, IconSearch, LogoMark } from "@/components/ui/icons";

const LINKS = [
  { href: "/mandis", label: "Mandis", match: (p) => p.startsWith("/mandis") },
  { href: "/restaurants", label: "Restaurants", match: (p) => p.startsWith("/restaurants") },
  { href: "/offers", label: "Offers", match: (p) => p.startsWith("/offers") },
  { href: "/partner", label: "Partner", match: (p) => p.startsWith("/partner") },
];

export default function Navbar() {
  const { count } = useCart();
  const { user } = useAuth();
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const submitSearch = (e) => {
    e.preventDefault();
    const term = query.trim();
    setMobileSearchOpen(false);
    router.push(term ? `/mandis?q=${encodeURIComponent(term)}` : "/mandis");
  };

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
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (link) => link.match(pathname);
  const accountActive =
    pathname.startsWith("/account") || pathname.startsWith("/login") || pathname.startsWith("/register");

  return (
    <header className="fixed inset-x-0 top-3 z-50 sm:top-4">
      <div className="shell">
        <motion.div
          initial={{ y: -70, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          className={`flex h-[60px] items-center justify-between gap-2 rounded-full border px-3 pl-2 transition-[background-color,border-color,box-shadow] duration-500 sm:px-4 ${
            scrolled ? "border-ink/15 bg-surface shadow-soft" : "border-ink/10 bg-surface/85 shadow-none"
          }`}
        >
          <Link href="/" prefetch onClick={onLogoClick} className="flex min-w-0 items-center gap-2.5" aria-label="Home Mandi — home">
            <LogoMark size={38} className="shrink-0" />
            <span className="flex items-baseline gap-1.5 whitespace-nowrap text-lg font-extrabold tracking-tight">
              Home
              <span className="font-display text-[22px] font-semibold italic text-accent">Mandi</span>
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
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    active ? "bg-accent/10 text-ink" : "text-ink/70 hover:bg-accent/10 hover:text-ink"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* search — inline pill on md+ screens */}
          <form
            role="search"
            onSubmit={submitSearch}
            className="mx-2 hidden h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-ink/15 bg-card/70 px-3.5 transition-colors focus-within:border-accent/60 md:flex lg:max-w-md"
          >
            <IconSearch width={17} height={17} className="shrink-0 text-soft" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search mandi, biryani, shawarma…"
              aria-label="Search dishes"
              className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-soft"
            />
          </form>

          <div className="flex shrink-0 items-center gap-2">
            {/* search toggle — mobile/tablet */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
              aria-expanded={mobileSearchOpen}
              className={`grid h-10 w-10 place-items-center rounded-full border transition-all active:scale-90 md:hidden ${
                mobileSearchOpen ? "border-accent/60 bg-accent/10 text-accent" : "border-ink/15 bg-surface text-ink"
              }`}
            >
              <IconSearch width={18} height={18} />
            </button>
            <ThemeToggle />
            <NotificationBell />

            <Link
              href="/cart"
              aria-label={`View basket, ${count} item${count === 1 ? "" : "s"}`}
              className="relative hidden h-10 w-10 place-items-center rounded-full border border-ink/15 bg-surface text-ink transition-all hover:border-accent/60 hover:text-accent active:scale-90 md:grid"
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
                    className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-extrabold text-onaccent"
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
                className={`hidden items-center gap-2 rounded-full py-1.5 pl-1.5 pr-1.5 transition-colors sm:border sm:pr-3 md:flex ${
                  accountActive ? "sm:border-accent/60 sm:bg-accent/10" : "sm:border-ink/15 sm:bg-surface/70 sm:hover:border-accent/60"
                }`}
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-xs font-extrabold text-onaccent" aria-hidden>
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
            <motion.form
              role="search"
              onSubmit={submitSearch}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 flex items-center gap-2 rounded-full border border-ink/15 bg-surface p-1.5 pl-4 shadow-soft md:hidden"
            >
              <IconSearch width={17} height={17} className="shrink-0 text-soft" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search mandi, biryani, shawarma…"
                aria-label="Search dishes"
                autoFocus
                className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-soft"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-accent px-4 py-2.5 text-sm font-bold text-onaccent transition-transform hover:scale-[1.03] active:scale-95"
              >
                Search
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
