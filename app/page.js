import Image from "next/image";
import Link from "next/link";
import HomeSearch from "@/components/home/HomeSearch";
import HomeFoodSection from "@/components/home/HomeFoodSection";
import BannerCarousel from "@/components/home/BannerCarousel";
import RecommendationsRail from "@/components/home/RecommendationsRail";
import RestaurantCard from "@/components/cards/RestaurantCard";
import DishCard from "@/components/cards/DishCard";
import { IconArrow, IconPin } from "@/components/ui/icons";
import { fetchRestaurants, fetchAllDishes, fetchNewDishes, fetchBanners } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Home Mandi — Royal Mandi, Smart Return",
  description:
    "Slow-cooked royal mandi, saffron-layered rice and a steel-thali return system, delivered by your favourite local kitchens.",
};

/**
 * Swipeable snap rail at every size — bleed to screen edges on mobile.
 * data-lenis-prevent keeps Lenis from hijacking touch/wheel inside the
 * rail (which otherwise forces vertical page scroll). No entrance
 * animations on rail items — they caused vertical jostling while swiping.
 */
const railCls =
  "no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:gap-4 sm:px-8 lg:mx-0 lg:px-0";

function SectionRow({ title, href, label = "View all" }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <h2 className="text-lg font-extrabold tracking-tight sm:text-2xl">{title}</h2>
      {href && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-accent hover:underline"
        >
          {label} <IconArrow width={14} height={14} />
        </Link>
      )}
    </div>
  );
}

/**
 * App-style home, in order:
 * search → admin banners → circular restaurant icons → most popular dishes
 * (filterable) → recommendations for repeat buyers → newly arrived →
 * popular restaurants. Coupons live on /offers, not here.
 * Every rail is horizontally scrollable; empty sections hide themselves.
 */
export default async function HomePage() {
  const [restaurants, dishes, banners, newDishes] = await Promise.all([
    fetchRestaurants(),
    fetchAllDishes(),
    fetchBanners(),
    fetchNewDishes(8),
  ]);
  const topRestaurants = restaurants.slice(0, 8);
  const circleRestaurants = restaurants.slice(0, 12);
  const homeBase = restaurants[0] ? `${restaurants[0].city} · ${restaurants[0].area}` : null;
  const isEmpty = restaurants.length === 0 && dishes.length === 0;

  return (
    <div className="pb-10 sm:pb-16">
      {/* search header — centered */}
      <section className="shell relative overflow-hidden pt-20 sm:pt-28">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-0 mx-auto h-56 max-w-2xl">
          <div className="glow-drift absolute -left-8 top-2 h-44 w-44 rounded-full bg-accent/20 blur-3xl" />
          <div className="glow-drift-slow absolute -right-8 top-10 h-40 w-40 rounded-full bg-flame/15 blur-3xl" />
        </div>
        <div className="relative flex flex-col items-center text-center">
          {homeBase && (
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-soft">
              <span className="text-accent">
                <IconPin width={14} height={14} />
              </span>
              {homeBase}
            </p>
          )}
          <h1 className="balance mt-2.5 max-w-xl text-[26px] font-extrabold leading-[1.08] tracking-tight sm:text-4xl">
            What are you <em className="font-display font-medium italic text-accent">craving?</em>
          </h1>
          <div className="mt-4 w-full max-w-xl">
            <HomeSearch />
          </div>
        </div>
      </section>

      {isEmpty && (
        <section className="shell mt-14 text-center">
          <p className="text-lg font-extrabold tracking-tight">The ovens are warming up</p>
          <p className="pretty mx-auto mt-2 max-w-md text-sm font-medium text-soft">
            No kitchens are live yet. Once a restaurant is approved, it will appear here automatically.
          </p>
        </section>
      )}

      {/* 1. Admin banners */}
      <BannerCarousel banners={banners} />

      {/* 2. Circular restaurant icons */}
      {circleRestaurants.length > 0 && (
        <section aria-label="Our restaurants" className="shell mt-8 sm:mt-10">
          <ul
            data-lenis-prevent
            className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:gap-5 sm:px-8 lg:mx-0 lg:justify-center lg:px-0"
          >
            {circleRestaurants.map((r) => (
              <li key={r.slug} className="shrink-0 snap-start">
                <Link href={`/restaurants/${r.slug}`} className="group flex w-[72px] flex-col items-center gap-1.5">
                  <span className="relative block h-16 w-16 overflow-hidden rounded-full border border-ink/10 transition-transform duration-300 group-hover:scale-105 sm:h-[72px] sm:w-[72px]">
                    <Image src={r.image} alt={r.name} fill sizes="72px" className="object-cover" />
                  </span>
                  <span className="w-full truncate text-center text-[11px] font-bold">{r.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 3. Most popular dishes (filterable) */}
      {dishes.length > 0 && (
        <section aria-label="Most popular" className="shell mt-7 sm:mt-12">
          <HomeFoodSection dishes={dishes} />
        </section>
      )}

      {/* 4. Recommendations for repeat buyers (hidden until they qualify) */}
      <RecommendationsRail />

      {/* 5. Newly arrived */}
      {newDishes.length > 0 && (
        <section aria-label="Newly arrived" className="shell mt-7 sm:mt-12">
          <SectionRow title="Newly arrived" href="/mandis" />
          <div className={railCls} data-lenis-prevent>
            {newDishes.map((dish) => (
              <div key={dish.id} className="w-[54%] shrink-0 snap-center sm:w-[260px] lg:w-[272px]">
                <DishCard dish={dish} compact />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. Popular restaurants */}
      {topRestaurants.length > 0 && (
        <section aria-label="Popular restaurants" className="shell mt-7 sm:mt-12">
          <SectionRow title="Popular restaurants" href="/restaurants" />
          <div className={railCls} data-lenis-prevent>
            {topRestaurants.map((restaurant) => (
              <div key={restaurant.slug} className="w-[80%] shrink-0 snap-center sm:w-[340px]">
                <RestaurantCard restaurant={restaurant} compact />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
