import Image from "next/image";
import Link from "next/link";
import HomeSearch from "@/components/home/HomeSearch";
import HomeFoodSection from "@/components/home/HomeFoodSection";
import RestaurantCard from "@/components/cards/RestaurantCard";
import DishCard from "@/components/cards/DishCard";
import OfferCard from "@/components/cards/OfferCard";
import { IconArrow, IconPin } from "@/components/ui/icons";
import { fetchRestaurants, fetchAllDishes, fetchCoupons } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Home Mandi — Royal Mandi, Smart Return",
  description:
    "Slow-cooked royal mandi, saffron-layered rice and a steel-thali return system — a smooth, modern demo experience.",
};

const CATEGORIES = [
  { label: "Mandi", img: "/images/menu/chicken-mandi.webp", q: "mandi" },
  { label: "Arabic", img: "/images/menu/mixed-grill.webp", q: "arabic" },
  { label: "Yemeni", img: "/images/menu/roasted-chicken-mandi.webp", q: "yemeni" },
  { label: "Shawarma", img: "/images/menu/shawarma-wrap.webp", q: "shawarma" },
  { label: "Hyderabadi", img: "/images/menu/hyderabadi-biryani.webp", q: "hyderabadi" },
  { label: "Coastal", img: "/images/menu/seafood-platter.webp", q: "coastal" },
  { label: "Royal", img: "/images/menu/royal-platter.webp", q: "royal" },
  { label: "Old City", img: "/images/menu/haleem.webp", q: "old" },
];

function freshFrom(dishes) {
  const seen = new Set();
  const deduped = dishes.filter((d) => (seen.has(d.name) ? false : (seen.add(d.name), true)));
  const starters = deduped.filter((d) => d.tag === "Starter");
  return (starters.length >= 4 ? starters : deduped).slice(0, 4);
}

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
 * App-style home page — search and categories on top, then offers
 * (laptop), top restaurants, a filtered food rail and fresh additions.
 * Partner lives in the navbar (laptop) and profile menu (mobile).
 * Every rail is horizontally scrollable; "View all" goes to the full list.
 */
export default async function HomePage() {
  const restaurants = await fetchRestaurants();
  const topRestaurants = [...restaurants]
    .sort((a, b) => b.rating - a.rating || b.reviews - a.reviews)
    .slice(0, 8);
  const dishes = await fetchAllDishes();
  const offersList = await fetchCoupons();
  const freshAdditions = freshFrom(dishes);

  return (
    <div className="pb-10 sm:pb-16">
      {/* search header — centered */}
      <section className="shell pt-20 sm:pt-28">
        <div className="flex flex-col items-center text-center">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-soft">
            <span className="text-accent">
              <IconPin width={14} height={14} />
            </span>
            Hyderabad · Banjara Hills
          </p>
          <h1 className="balance mt-2.5 max-w-xl text-[26px] font-extrabold leading-[1.08] tracking-tight sm:text-4xl">
            What are you <em className="font-display font-medium italic text-accent">craving?</em>
          </h1>
          <div className="mt-4 w-full max-w-xl">
            <HomeSearch />
          </div>
        </div>

        {/* category tiles */}
        <ul
          aria-label="Categories"
          data-lenis-prevent
          className="no-scrollbar -mx-5 mt-5 flex gap-3 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:gap-4 sm:px-8 lg:mx-0 lg:justify-center lg:px-0"
        >
          {CATEGORIES.map((cat) => (
            <li key={cat.label} className="shrink-0 snap-start">
              <Link
                href={`/restaurants?q=${encodeURIComponent(cat.q)}`}
                className="group flex w-16 flex-col items-center gap-1.5"
              >
                <span className="relative block h-14 w-14 overflow-hidden rounded-full border border-ink/10 transition-transform duration-300 group-hover:scale-105">
                  <Image src={cat.img} alt={cat.label} fill sizes="56px" className="object-cover" />
                </span>
                <span className="whitespace-nowrap text-[11px] font-bold">{cat.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* offers — laptop only, small compact cards */}
      <section aria-label="Today's offers" className="shell mt-10 hidden md:block">
        <SectionRow title="Today's offers" href="/offers" />
        <div className={railCls} data-lenis-prevent>
          {offersList.map((offer) => (
            <div key={offer.code} className="w-[248px] shrink-0 snap-center sm:w-[272px]">
              <OfferCard offer={offer} compact />
            </div>
          ))}
        </div>
      </section>

      {/* top restaurants — compact low cards in a swipe rail */}
      <section aria-label="Top restaurants" className="shell mt-7 sm:mt-12">
        <SectionRow title="Top restaurants" href="/restaurants" />
        <div className={railCls} data-lenis-prevent>
          {topRestaurants.map((restaurant) => (
            <div key={restaurant.slug} className="w-[80%] shrink-0 snap-center sm:w-[340px]">
              <RestaurantCard restaurant={restaurant} compact />
            </div>
          ))}
        </div>
      </section>

      {/* food — separate from restaurants, with filters */}
      <section aria-label="Mandis" className="shell mt-7 sm:mt-12">
        <HomeFoodSection dishes={dishes} />
      </section>

      {/* fresh additions */}
      <section aria-label="Fresh additions" className="shell mt-7 sm:mt-12">
        <SectionRow title="Fresh additions" href="/mandis" />
        <div className={railCls} data-lenis-prevent>
          {freshAdditions.map((dish) => (
            <div key={dish.id} className="w-[54%] shrink-0 snap-center sm:w-[260px] lg:w-[272px]">
              <DishCard dish={dish} compact />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
