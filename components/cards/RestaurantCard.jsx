import Image from "next/image";
import Link from "next/link";
import { IconArrow, IconClock, IconPin, IconStar } from "@/components/ui/icons";

/**
 * Kitchen card — photo-first with a gradient scrim, cuisine + delivery
 * chips on the image, rating pill, and a clean Location / Time /
 * Minimum footer. Compact variant (mobile list rows) keeps the small
 * horizontal shape but with the same chips and rating treatment.
 */
export default function RestaurantCard({ restaurant, compact = false }) {
  const freeDelivery = restaurant.delivery === "Free delivery";

  if (compact) {
    // Mobile row: flat and clean — thin border only, NO shadow/lift effects.
    return (
      <Link
        href={`/restaurants/${restaurant.slug}`}
        className="group flex h-[104px] items-stretch overflow-hidden rounded-[16px] border border-ink/10 bg-card active:border-accent/60 sm:h-[112px]"
      >
        <span className="relative block w-[108px] shrink-0 overflow-hidden bg-surface sm:w-[128px]">
          <Image
            src={restaurant.image}
            alt={restaurant.name}
            fill
            sizes="140px"
            className="object-cover"
          />
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-neutral-900">
            <span className="text-amber-500">
              <IconStar />
            </span>
            {restaurant.rating.toFixed(1)}
            <span className="font-semibold text-neutral-500">({restaurant.reviews.toLocaleString("en-IN")})</span>
          </span>
          {freeDelivery && (
            <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-onaccent">
              Free delivery
            </span>
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-3.5 py-3 sm:px-4">
          <span className="truncate text-[16px] font-extrabold tracking-tight">{restaurant.name}</span>
          <span className="truncate text-[11px] font-bold uppercase tracking-[0.14em] text-accent">{restaurant.cuisine}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-semibold text-soft sm:text-xs">
            <span className="inline-flex items-center gap-1">
              <IconPin width={12} height={12} className="text-accent" /> {restaurant.area}
            </span>
            <span className="inline-flex items-center gap-1">
              <IconClock width={12} height={12} className="text-accent" /> {restaurant.time}
            </span>
            <span>Min ₹{restaurant.minOrder}</span>
          </span>
        </span>
        <span className="grid w-7 shrink-0 place-items-center text-soft group-active:text-accent">
          <IconArrow width={16} height={16} />
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={`/restaurants/${restaurant.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-ink/10 bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-accent/60 hover:shadow-lift"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-surface">
        <Image
          src={restaurant.image}
          alt={restaurant.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/10" />
        <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white sm:left-4 sm:top-4">
          {restaurant.cuisine}
        </span>
        {freeDelivery && (
          <span className="absolute right-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-onaccent sm:right-4 sm:top-4">
            Free delivery
          </span>
        )}
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-neutral-900 shadow sm:bottom-4 sm:left-4">
          <span className="text-amber-500">
            <IconStar />
          </span>
          {restaurant.rating.toFixed(1)}
          <span className="font-semibold text-neutral-500">({restaurant.reviews.toLocaleString("en-IN")})</span>
        </span>
        <span className="absolute bottom-3 right-3 hidden items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white sm:bottom-4 sm:right-4 sm:inline-flex">
          <IconClock width={12} height={12} className="text-accent" /> {restaurant.time}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="line-clamp-1 font-display text-xl font-bold leading-snug tracking-tight">
          {restaurant.name}
        </h3>
        <p className="pretty mt-1 line-clamp-2 min-h-[40px] text-[13px] leading-relaxed text-soft">
          {restaurant.tagline}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-ink/10 pt-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.16em] text-soft">
              <IconPin width={11} height={11} className="text-accent" /> Location
            </p>
            <p className="mt-1 truncate text-[13px] font-bold">{restaurant.city}</p>
            <p className="truncate text-[11px] font-semibold text-soft">{restaurant.area}</p>
          </div>
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.16em] text-soft">
              <IconClock width={11} height={11} className="text-accent" /> Time
            </p>
            <p className="mt-1 truncate text-[13px] font-bold">{restaurant.time}</p>
            <p className="truncate text-[11px] font-semibold text-soft">delivery window</p>
          </div>
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.16em] text-soft">
              <span className="text-accent">₹</span> Minimum
            </p>
            <p className="mt-1 truncate text-[13px] font-bold">{restaurant.minOrder}</p>
            <p className="truncate text-[11px] font-semibold text-soft">order value</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-4">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-accent">
            View kitchen
          </span>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-accent/10 text-accent transition-all duration-300 group-hover:translate-x-1 group-hover:bg-accent group-hover:text-onaccent">
            <IconArrow width={15} height={15} />
          </span>
        </div>
      </div>
    </Link>
  );
}
