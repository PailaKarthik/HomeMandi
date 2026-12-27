import { LogoMark } from "./icons";

/**
 * Simple loader: the Home Mandi logo over one thin sliding bar.
 * (Replaces the old orbiting-food-icons animation — one clean loader,
 * used everywhere, nothing redundant.)
 */
export default function PlateLoader({ className = "" }) {
  return (
    <div role="status" aria-label="Loading" className={`flex flex-col items-center justify-center gap-4 ${className}`}>
      <LogoMark size={54} className="animate-pulse" />
      <span aria-hidden className="relative block h-1 w-24 overflow-hidden rounded-full bg-ink/10">
        <span className="absolute inset-y-0 w-10 animate-loadbar rounded-full bg-accent" />
      </span>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
