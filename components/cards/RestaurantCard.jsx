import Image from "next/image";
import Link from "next/link";
import { IconArrow, IconStar } from "@/components/ui/icons";

/**
 * Compact formal kitchen card — like real food apps: small rectangle on
 * mobile (2 across), structured Location/Time/Minimum table from sm up.
 */
export default function RestaurantCard({ restaurant, compact = false }) {
  if (compact) {
    return (
      <Link
        href={`/restaurants/${restaurant.slug}`}
        className="group flex h-[92px] overflow-hidden rounded-[16px] border border-ink/10 bg-card transition-colors duration-300 hover:border-accent/50 sm:h-[116px] sm:rounded-[18px]"
      >
        <span className="relative block w-[92px] shrink-0 overflow-hidden bg-surface sm:w-[116px]">
          <Image
            src={restaurant.image}
            alt={restaurant.name}
            fill
            sizes="116px"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
          />
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-neutral-900">
            <span className="text-amber-500">
              <IconStar />
            </span>
            {restaurant.rating.toFixed(1)}
          </span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 p-2.5 sm:gap-1 sm:p-3">
          <span className="truncate text-sm font-bold tracking-tight sm:text-[15px]">{restaurant.name}</span>
          <span className="truncate text-[11px] font-semibold text-soft sm:text-xs">
            {restaurant.cuisine} · {restaurant.area}
          </span>
          <span className="truncate text-[11px] font-bold text-accent">
            {restaurant.time} · Min ₹{restaurant.minOrder}
            {restaurant.delivery === "Free delivery" ? " · Free delivery" : ""}
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={`/restaurants/${restaurant.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-[18px] border border-ink/10 bg-card transition-colors duration-300 hover:border-accent/50 sm:rounded-[20px]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-surface">
        <Image
          src={restaurant.image}
          alt={restaurant.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-bold text-neutral-900 sm:bottom-4 sm:left-4 sm:px-2.5 sm:text-xs">
          <span className="text-amber-500">
            <IconStar />
          </span>
          {restaurant.rating.toFixed(1)}
          <span className="hidden font-semibold text-neutral-500 sm:inline">
            ({restaurant.reviews.toLocaleString("en-IN")})
          </span>
        </span>
        {restaurant.delivery === "Free delivery" && (
          <span className="absolute bottom-4 right-4 hidden rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-sm sm:inline-flex">
            Free delivery
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-accent sm:text-[10px]">
          {restaurant.cuisine}
        </p>
        <h3 className="mt-1.5 line-clamp-2 min-h-[42px] font-display text-[16px] font-semibold leading-snug tracking-tight sm:mt-2 sm:line-clamp-1 sm:min-h-0 sm:text-[20px]">
          {restaurant.name}
        </h3>
        <p className="pretty mt-1.5 line-clamp-2 min-h-[36px] text-[13px] leading-relaxed text-soft sm:mt-2 sm:min-h-[44px] sm:text-sm">
          {restaurant.tagline}
        </p>

        <div className="mt-auto">
          {/* mobile meta row */}
          <div className="mt-3.5 flex items-baseline justify-between gap-2 border-t border-ink/10 pt-3 text-[11px] sm:hidden">
            <span className="min-w-0 truncate font-semibold text-soft">
              {restaurant.city} · {restaurant.time}
            </span>
            <span className="shrink-0 font-bold">₹{restaurant.minOrder} min</span>
          </div>

          {/* sm+ structured footer */}
          <div className="hidden pt-4 sm:block">
            <div className="grid grid-cols-3 gap-3 border-t border-ink/10 pt-4">
              {[
                ["Location", restaurant.city],
                ["Time", restaurant.time],
                ["Minimum", `₹${restaurant.minOrder}`],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-soft">{label}</p>
                  <p className="mt-1 truncate text-[13px] font-bold">{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-4">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-soft transition-colors group-hover:text-accent">
                View kitchen
              </span>
              <span className="text-soft transition-all duration-300 group-hover:translate-x-1 group-hover:text-accent">
                <IconArrow width={16} height={16} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
