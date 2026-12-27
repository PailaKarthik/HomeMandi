import Link from "next/link";
import { IconArrow } from "@/components/ui/icons";

export default function NotFound() {
  return (
    <section className="shell flex min-h-[80vh] flex-col items-center justify-center pb-20 pt-28 text-center">
      <div className="flex flex-col items-center" aria-hidden>
        <div className="mb-1 flex items-end gap-2.5">
          <span className="steam-line" />
          <span className="steam-line" style={{ height: 34, animationDelay: "0.35s" }} />
          <span className="steam-line" style={{ animationDelay: "0.7s" }} />
        </div>
        <div className="h-3 w-36 rounded-full bg-accent" />
        <div className="h-14 w-44 rounded-b-[999px] rounded-t-md bg-gradient-to-b from-gold to-flame/70" />
      </div>

      <p className="mt-8 font-display text-7xl font-semibold italic leading-none text-accent sm:text-8xl">404</p>
      <h1 className="balance mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
        This platter wandered off
      </h1>
      <p className="pretty mt-4 max-w-md text-base leading-relaxed text-soft">
        The page you&apos;re looking for isn&apos;t on the menu. Let&apos;s get you back
        to the kitchens while everything&apos;s still hot.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 text-base font-extrabold text-onaccent shadow-glow transition-transform hover:scale-[1.03] active:scale-95"
        >
          Back home <IconArrow width={18} height={18} />
        </Link>
        <Link
          href="/mandis"
          className="inline-flex items-center rounded-full border border-ink/20 px-7 py-4 text-base font-extrabold transition-colors hover:border-accent/60 hover:text-accent"
        >
          Browse mandis
        </Link>
        <Link
          href="/restaurants"
          className="inline-flex items-center rounded-full border border-ink/20 px-7 py-4 text-base font-extrabold transition-colors hover:border-accent/60 hover:text-accent"
        >
          Visit restaurants
        </Link>
      </div>
    </section>
  );
}
