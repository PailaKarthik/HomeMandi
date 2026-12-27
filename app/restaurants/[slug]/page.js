import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import DishCard from "@/components/cards/DishCard";
import ReviewSection from "@/components/reviews/ReviewSection";
import Reveal from "@/components/ui/Reveal";
import { fetchRestaurantBySlug, fetchCoupons } from "@/lib/server/catalog";
import { IconArrow, IconClock, IconPin, IconShield, IconStar } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await fetchRestaurantBySlug(slug);
  if (!data) return { title: "Kitchen not found — Home Mandi" };
  return {
    title: `${data.restaurant.name} — Home Mandi`,
    description: data.restaurant.tagline,
  };
}

function MenuGroup({ eyebrow, title, dishes }) {
  if (!dishes?.length) return null;
  return (
    <section className="mt-14 first:mt-0">
      <p className="eyebrow">
        <span aria-hidden className="h-px w-8 bg-accent" /> {eyebrow}
      </p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        {dishes.map((dish, i) => (
          <Reveal key={dish.id} delay={(i % 2) * 0.07} className="h-full">
            <DishCard dish={dish} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export default async function RestaurantPage({ params }) {
  const { slug } = await params;
  const data = await fetchRestaurantBySlug(slug);
  if (!data) notFound();
  const { restaurant, menu } = data;
  const coupons = await fetchCoupons();
  const promo = coupons[0];

  return (
    <article>
      {/* header image */}
      <header className="relative h-[54vh] max-h-[560px] min-h-[400px]">
        <Image
          src={restaurant.image}
          alt={restaurant.name}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/20" />
        <div className="shell absolute inset-x-0 bottom-0 pb-8 text-white sm:pb-10">
          <Link
            href="/restaurants"
            className="inline-flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 text-sm font-bold backdrop-blur-md transition-colors hover:bg-black/60"
          >
            <span className="rotate-180">
              <IconArrow width={15} height={15} />
            </span>
            All mandis
          </Link>
          <h1 className="balance mt-5 max-w-3xl text-[32px] font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            {restaurant.name}
          </h1>
          <p className="pretty mt-3 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
            {restaurant.tagline}
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-bold backdrop-blur-md">
              <span className="text-accent">
                <IconStar />
              </span>
              {Number(restaurant.rating).toFixed(1)} · {restaurant.reviews.toLocaleString("en-IN")} reviews
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-bold backdrop-blur-md">
              <IconClock width={15} height={15} className="text-accent" /> {restaurant.time}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-bold backdrop-blur-md">
              <IconPin width={15} height={15} className="text-accent" /> {restaurant.area}, {restaurant.city}
            </span>
          </div>
        </div>
      </header>

      <div className="shell grid gap-12 py-14 sm:py-16 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <p className="balance font-display text-2xl font-medium italic leading-snug text-ink/90 sm:text-[28px]">
            “{restaurant.cuisine}, cooked the slow way — and served like it matters.”
          </p>
          <MenuGroup eyebrow="To wake the fire" title="Starters" dishes={menu.starters} />
          <MenuGroup eyebrow="From the clay oven" title="Mandi & mains" dishes={menu.mains} />
          <MenuGroup eyebrow="Rice, breads & sips" title="Sides & drinks" dishes={menu.extras} />
        </div>

        <aside className="h-fit space-y-5 lg:sticky lg:top-28">
          <div className="rounded-[20px] border border-ink/10 bg-card p-6">
            <h2 className="text-sm font-extrabold uppercase tracking-[0.18em] text-accent">Kitchen facts</h2>
            <dl className="mt-4 space-y-3.5 text-sm">
              {[
                ["Location", `${restaurant.area}, ${restaurant.city}`],
                ["Cuisine", restaurant.cuisine],
                ["Delivery window", restaurant.time],
                ["Delivery", restaurant.delivery],
                ["Minimum order", `₹${restaurant.minOrder}`],
              ].map(([term, value]) => (
                <div key={term} className="flex items-baseline justify-between gap-4 border-b border-dashed border-ink/10 pb-3 last:border-0 last:pb-0">
                  <dt className="shrink-0 font-semibold text-soft">{term}</dt>
                  <dd className="min-w-0 text-right font-extrabold">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div
            className="noise relative overflow-hidden rounded-[20px] p-6"
            style={{ backgroundColor: "#201206", color: "#fff0dc" }}
          >
            <div className="relative">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-[#f59e0b]/20 text-[#f5b25e]">
                <IconShield width={20} height={20} />
              </span>
              <h3 className="mt-4 text-lg font-extrabold">Arrives in a steel thali</h3>
              <p className="pretty mt-2 text-sm leading-relaxed text-[#fff0dc]/70">
                A refundable ₹99 deposit holds your thali. Return it at pickup and the
                deposit comes straight back — royal dining, smart return.
              </p>
            </div>
          </div>

          {promo && (
            <Link
              href="/offers"
              className="flex items-center justify-between gap-4 rounded-[20px] border border-accent/40 bg-accent/10 p-6 transition-colors hover:bg-accent/15"
            >
              <span>
                <span className="block font-extrabold text-accent">{promo.title || promo.value}</span>
                <span className="mt-1 block text-sm font-semibold text-soft">Code {promo.code} · {promo.value}</span>
              </span>
              <IconArrow width={20} height={20} className="shrink-0 text-accent" />
            </Link>
          )}
        </aside>
      </div>

      <div className="shell pb-20">
        <ReviewSection slug={slug} />
      </div>
    </article>
  );
}
