import Image from "next/image";
import Link from "next/link";
import BannerCarousel from "@/components/home/BannerCarousel";
import RecommendationsRail from "@/components/home/RecommendationsRail";
import RestaurantCard from "@/components/cards/RestaurantCard";
import DishCard from "@/components/cards/DishCard";
import { IconArrow } from "@/components/ui/icons";
import { fetchRestaurants, fetchAllDishes, fetchBanners } from "@/lib/server/catalog";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import RestaurantDashboard from "@/components/dashboard/RestaurantDashboard";
import DeliveryDashboard from "@/components/dashboard/DeliveryDashboard";
import { normalizeRole } from "@/lib/domain/roles";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Home Mandi — Order Food Online",
  description:
    "Order mandi, biryani and more from local restaurants near you.",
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
 * Home — exactly these sections, in this order (search lives in the navbar):
 *   1. banners
 *   2. circular restaurants
 *   3. recommendations (from the customer's own order history, backend-scored;
 *      hidden for guests / first-time buyers)
 *   4. popular choices (most-ordered dishes)
 *   5. most rated (highest-rated dishes)
 *   6. popular restaurants
 * No filter chips on home — filtering lives on /mandis and /restaurants.
 * Every rail is horizontally scrollable; empty sections hide themselves.
 */
export default async function HomePage() {
  // Staff homes: admins go to /overview; restaurant owners and riders
  // get their dashboard rendered right here at "/" (their main home).
  const role = normalizeRole((await cookies()).get("hm-user-role")?.value);
  if (role === "admin") redirect("/overview");
  if (role === "restaurant") return <RestaurantDashboard />;
  if (role === "delivery") return <DeliveryDashboard />;

  const [restaurants, dishes, banners] = await Promise.all([
    fetchRestaurants(),
    fetchAllDishes(),
    fetchBanners(),
  ]);
  const topRestaurants = restaurants.slice(0, 8);
  const circleRestaurants = restaurants.slice(0, 12);
  // fetchAllDishes is already ordered by real order count, then rating.
  const popularChoices = dishes.slice(0, 10);
  const mostRated = [...dishes].sort((a, b) => b.rating - a.rating || Number(b.orderCount || 0) - Number(a.orderCount || 0)).slice(0, 10);
  const isEmpty = restaurants.length === 0 && dishes.length === 0;

  return (
    <div className="pb-10 pt-[66px] sm:pb-16">
      {isEmpty && (
        <section className="shell mt-14 text-center">
          <p className="text-lg font-extrabold tracking-tight">No restaurants yet</p>
          <p className="pretty mx-auto mt-2 max-w-md text-sm font-medium text-soft">
            Once a restaurant joins Home Mandi, its menu will appear here.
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

      {/* 3. Recommendations from the customer's order history (backend-scored;
             hidden for guests and first-time buyers) */}
      <RecommendationsRail />

      {/* 4. Popular choices — most-ordered dishes */}
      {popularChoices.length > 0 && (
        <section aria-label="Popular choices" className="shell mt-7 sm:mt-12">
          <SectionRow title="Popular choices" href="/mandis" />
          <div className={railCls} data-lenis-prevent>
            {popularChoices.map((dish) => (
              <div key={dish.id} className="w-[54%] shrink-0 snap-center sm:w-[260px] lg:w-[272px]">
                <DishCard dish={dish} compact />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Most rated dishes */}
      {mostRated.length > 0 && (
        <section aria-label="Most rated" className="shell mt-7 sm:mt-12">
          <SectionRow title="Most rated" href="/mandis" />
          <div className={railCls} data-lenis-prevent>
            {mostRated.map((dish) => (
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
