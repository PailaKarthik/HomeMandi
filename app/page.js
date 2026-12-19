import Image from "next/image";
import Link from "next/link";
import HomeSearch from "@/components/HomeSearch";
import HomeFoodSection from "@/components/HomeFoodSection";
import Reveal from "@/components/Reveal";
import RestaurantCard from "@/components/RestaurantCard";
import DishCard from "@/components/DishCard";
import OfferCard from "@/components/OfferCard";
import { IconArrow, IconPin } from "@/components/icons";
import { RESTAURANTS, ALL_DISHES, MENU_POOL, OFFERS } from "@/lib/data";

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

const topRestaurants = [...RESTAURANTS]
  .sort((a, b) => b.rating - a.rating || b.reviews - a.reviews)
  .slice(0, 8);

/** Swipeable snap rail at every size — bleed to screen edges on mobile. */
const railCls =
  "no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-5 pb-2 sm:-mx-8 sm:gap-4 sm:px-8 lg:mx-0 lg:px-0";

function SectionRow({ title, href, label = "View all" }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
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
export default function HomePage() {
  return (
    <div className="pb-16">
      {/* search header — centered on laptop */}
      <section className="shell pt-20 sm:pt-28">
        <Reveal className="flex flex-col items-center text-center">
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
        </Reveal>

        {/* category tiles */}
        <Reveal delay={0.08}>
          <ul
            aria-label="Categories"
            className="no-scrollbar -mx-5 mt-5 flex gap-3 overflow-x-auto scroll-smooth px-5 pb-1 sm:-mx-8 sm:gap-4 sm:px-8 lg:mx-0 lg:justify-center lg:px-0"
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
        </Reveal>
      </section>

      {/* offers — laptop only, small compact cards */}
      <section aria-label="Today's offers" className="shell mt-12 hidden md:block">
        <Reveal>
          <SectionRow title="Today's offers" href="/offers" />
        </Reveal>
        <div className={railCls}>
          {OFFERS.map((offer, i) => (
            <Reveal key={offer.code} delay={i * 0.05} className="w-[248px] shrink-0 snap-center sm:w-[272px]">
              <OfferCard offer={offer} compact />
            </Reveal>
          ))}
        </div>
      </section>

      {/* top restaurants — compact low cards in a swipe rail */}
      <section aria-label="Top restaurants" className="shell mt-8 sm:mt-12">
        <Reveal>
          <SectionRow title="Top restaurants" href="/restaurants" />
        </Reveal>
        <div className={railCls}>
          {topRestaurants.map((restaurant, i) => (
            <Reveal key={restaurant.slug} delay={Math.min(i, 3) * 0.05} className="h-full w-[80%] shrink-0 snap-center sm:w-[340px]">
              <RestaurantCard restaurant={restaurant} compact />
            </Reveal>
          ))}
        </div>
      </section>

      {/* food — separate from restaurants, with filters */}
      <section aria-label="Mandis" className="shell mt-8 sm:mt-12">
        <Reveal>
          <HomeFoodSection dishes={ALL_DISHES} />
        </Reveal>
      </section>

      {/* fresh additions */}
      <section aria-label="Fresh additions" className="shell mt-8 sm:mt-12">
        <Reveal>
          <SectionRow title="Fresh additions" href="/mandis" />
        </Reveal>
        <div className={railCls}>
          {MENU_POOL.slice(0, 4).map((dish, i) => (
            <Reveal key={dish.id} delay={Math.min(i, 3) * 0.05} className="h-full w-[54%] shrink-0 snap-center sm:w-[260px] lg:w-[272px]">
              <DishCard dish={dish} compact />
            </Reveal>
          ))}
        </div>
      </section>

    </div>
  );
}
