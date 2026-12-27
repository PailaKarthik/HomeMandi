import Link from "next/link";
import { LogoMark } from "@/components/ui/icons";
import { fetchRestaurants } from "@/lib/server/catalog";

const COLUMNS = [
  {
    title: "Explore",
    links: [
      { href: "/mandis", label: "All mandis" },
      { href: "/offers", label: "Offers" },
      { href: "/orders", label: "Your orders" },
      { href: "/account", label: "My account" },
    ],
  },
  {
    title: "For partners",
    links: [
      { href: "/partner", label: "Become a partner" },
      { href: "/partner", label: "Partner dashboard" },
      { href: "/partner", label: "Admin preview" },
    ],
  },
];

export default async function Footer() {
  const restaurants = await fetchRestaurants().catch(() => []);
  const cities = [...new Set(restaurants.map((r) => r.city).filter(Boolean))].slice(0, 4);
  return (
    <footer className="relative hidden overflow-hidden border-t border-ink/10 bg-surface md:block">
      <div className="shell pb-10 pt-16">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="min-w-0">
            <Link href="/" className="flex items-center gap-2.5">
              <LogoMark size={40} />
              <span className="flex items-baseline gap-1.5 text-xl font-extrabold tracking-tight">
                Home
                <span className="font-display text-2xl font-semibold italic text-accent">Mandi</span>
              </span>
            </Link>
            <p className="pretty mt-4 max-w-sm text-sm leading-relaxed text-soft">
              Royal mandi dining with a smart steel-thali return. Real accounts,
              menus and orders — payments are demo-only.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title} className="min-w-0">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-accent">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm font-semibold text-soft transition-colors hover:text-ink">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {cities.length > 0 && (
            <div className="min-w-0">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-accent">Now serving</h3>
              <ul className="mt-4 space-y-2.5 text-sm font-semibold text-soft">
                {cities.map((c) => <li key={c}>{c}</li>)}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-ink/10 pt-6 text-xs font-semibold text-soft sm:flex-row">
          <p>© 2026 Home Mandi · Built with Next.js</p>
          <p>Royal Dining · Smart Return</p>
        </div>
      </div>

      {/* Giant outline wordmark */}
      <div aria-hidden className="pointer-events-none select-none overflow-hidden pb-2">
        <p
          className="whitespace-nowrap text-center text-[13.5vw] font-black leading-[0.78] tracking-tight text-transparent"
          style={{ WebkitTextStroke: "1.5px rgb(var(--ink) / 0.14)" }}
        >
          HOME MANDI
        </p>
      </div>
    </footer>
  );
}
