
import Image from "next/image";
import Link from "next/link";
import BannerCarousel from "@/components/home/BannerCarousel";
import RecommendationsRail from "@/components/home/RecommendationsRail";
import RestaurantCard from "@/components/cards/RestaurantCard";
import DishCard from "@/components/cards/DishCard";
import { IconArrow } from "@/components/ui/icons";
import {
  fetchRestaurants,
  fetchPopularDishes,
  fetchMostRatedDishes,
  fetchBanners,
} from "@/lib/server/catalog";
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

const railCls =
  "no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:gap-4 sm:px-8 lg:mx-0 lg:px-0";

function SectionRow({ title, href, label = "View all" }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <h2 className="text-lg font-extrabold tracking-tight sm:text-2xl">
        {title}
      </h2>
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

// Local-only sample data. Never used in production.
const previewRestaurants = [
  {
    id: "preview-r1",
    slug: "al-noor-mandi",
    name: "Al Noor Mandi",
    city: "Visakhapatnam",
    area: "Madhurawada",
    cuisine: "Arabian Mandi",
    rating: 4.6,
    reviews: 248,
    time: "30–40 min",
    minOrder: 199,
    image: "/images/restaurants/al-noor-mandi.webp",
    tagline: "Authentic Arabian flavours and delicious mandi.",
    delivery: "Free delivery",
    status: "active",
  },
  {
    id: "preview-r2",
    slug: "royal-mandi-house",
    name: "Royal Mandi House",
    city: "Visakhapatnam",
    area: "MVP Colony",
    cuisine: "Mandi & Biryani",
    rating: 4.5,
    reviews: 186,
    time: "35–45 min",
    minOrder: 249,
    image: "/images/restaurants/royal-mandi-house.webp",
    tagline: "A royal spread of mandi, biryani and more.",
    delivery: "Free delivery",
    status: "active",
  },
  {
    id: "preview-r3",
    slug: "godavari-mandi-mahal",
    name: "Godavari Mandi Mahal",
    city: "Visakhapatnam",
    area: "Gajuwaka",
    cuisine: "Andhra & Mandi",
    rating: 4.4,
    reviews: 132,
    time: "25–35 min",
    minOrder: 179,
    image: "/images/restaurants/godavari-mandi-mahal.webp",
    tagline: "Andhra taste meets the mandi experience.",
    delivery: "Standard delivery",
    status: "active",
  },
  {
    id: "preview-r4",
    slug: "sultans-mandi-court",
    name: "Sultan's Mandi Court",
    city: "Visakhapatnam",
    area: "Dwaraka Nagar",
    cuisine: "Arabian Cuisine",
    rating: 4.7,
    reviews: 312,
    time: "30–45 min",
    minOrder: 299,
    image: "/images/restaurants/sultans-mandi-court.webp",
    tagline: "Generous portions made for sharing.",
    delivery: "Standard delivery",
    status: "active",
  },
];

const previewDishes = [
  {
    id: "preview-d1",
    restaurantId: "preview-r1",
    restaurantName: "Al Noor Mandi",
    restaurantSlug: "al-noor-mandi",
    restaurantCity: "Visakhapatnam",
    restaurantArea: "Madhurawada",
    restaurantCuisine: "Arabian Mandi",
    restaurantImage: "/images/restaurants/al-noor-mandi.webp",
    restaurantTime: "30–40 min",
    restaurantMinOrder: 199,
    restaurantDelivery: "Free delivery",
    restaurantRating: 4.6,
    restaurantReviews: 248,
    name: "Chicken Mandi",
    desc: "Aromatic rice served with flavourful roasted chicken.",
    price: 299,
    image: "/images/menu/chicken-mandi.webp",
    rating: 4.7,
    ratingCount: 124,
    ratingSource: "preview",
    time: "30–40 min",
    tag: "Bestseller",
    veg: false,
    serves: "Serves 1",
    isActive: true,
    orderCount: 120,
    createdAt: null,
  },
  {
    id: "preview-d2",
    restaurantId: "preview-r2",
    restaurantName: "Royal Mandi House",
    restaurantSlug: "royal-mandi-house",
    restaurantCity: "Visakhapatnam",
    restaurantArea: "MVP Colony",
    restaurantCuisine: "Mandi & Biryani",
    restaurantImage: "/images/restaurants/royal-mandi-house.webp",
    restaurantTime: "35–45 min",
    restaurantMinOrder: 249,
    restaurantDelivery: "Free delivery",
    restaurantRating: 4.5,
    restaurantReviews: 186,
    name: "Mutton Mandi",
    desc: "Tender mutton with fragrant Arabian-style rice.",
    price: 399,
    image: "/images/menu/mutton-mandi.webp",
    rating: 4.8,
    ratingCount: 96,
    ratingSource: "preview",
    time: "35–45 min",
    tag: "Popular",
    veg: false,
    serves: "Serves 1",
    isActive: true,
    orderCount: 95,
    createdAt: null,
  },
  {
    id: "preview-d3",
    restaurantId: "preview-r3",
    restaurantName: "Godavari Mandi Mahal",
    restaurantSlug: "godavari-mandi-mahal",
    restaurantCity: "Visakhapatnam",
    restaurantArea: "Gajuwaka",
    restaurantCuisine: "Andhra & Mandi",
    restaurantImage: "/images/restaurants/godavari-mandi-mahal.webp",
    restaurantTime: "25–35 min",
    restaurantMinOrder: 179,
    restaurantDelivery: "Standard delivery",
    restaurantRating: 4.4,
    restaurantReviews: 132,
    name: "Andhra Thali",
    desc: "A satisfying traditional Andhra meal.",
    price: 199,
    image: "/images/menu/andhra-thali.webp",
    rating: 4.5,
    ratingCount: 78,
    ratingSource: "preview",
    time: "25–35 min",
    tag: "Andhra special",
    veg: true,
    serves: "Serves 1",
    isActive: true,
    orderCount: 75,
    createdAt: null,
  },
  {
    id: "preview-d4",
    restaurantId: "preview-r4",
    restaurantName: "Sultan's Mandi Court",
    restaurantSlug: "sultans-mandi-court",
    restaurantCity: "Visakhapatnam",
    restaurantArea: "Dwaraka Nagar",
    restaurantCuisine: "Arabian Cuisine",
    restaurantImage: "/images/restaurants/sultans-mandi-court.webp",
    restaurantTime: "30–45 min",
    restaurantMinOrder: 299,
    restaurantDelivery: "Standard delivery",
    restaurantRating: 4.7,
    restaurantReviews: 312,
    name: "Family Mandi Platter",
    desc: "A generous mandi platter made for family sharing.",
    price: 799,
    image: "/images/menu/family-mandi-platter.webp",
    rating: 4.9,
    ratingCount: 142,
    ratingSource: "preview",
    time: "40–50 min",
    tag: "Family favourite",
    veg: false,
    serves: "Serves 3–4",
    isActive: true,
    orderCount: 140,
    createdAt: null,
  },
  {
    id: "preview-d5",
    restaurantId: "preview-r1",
    restaurantName: "Al Noor Mandi",
    restaurantSlug: "al-noor-mandi",
    restaurantCity: "Visakhapatnam",
    restaurantArea: "Madhurawada",
    restaurantCuisine: "Arabian Mandi",
    restaurantImage: "/images/restaurants/al-noor-mandi.webp",
    restaurantTime: "30–40 min",
    restaurantMinOrder: 199,
    restaurantDelivery: "Free delivery",
    restaurantRating: 4.6,
    restaurantReviews: 248,
    name: "Chicken 65",
    desc: "Crispy, spicy chicken bites.",
    price: 189,
    image: "/images/menu/chicken-65.webp",
    rating: 4.6,
    ratingCount: 64,
    ratingSource: "preview",
    time: "20–25 min",
    tag: "Snack",
    veg: false,
    serves: "Serves 1",
    isActive: true,
    orderCount: 60,
    createdAt: null,
  },
  {
    id: "preview-d6",
    restaurantId: "preview-r2",
    restaurantName: "Royal Mandi House",
    restaurantSlug: "royal-mandi-house",
    restaurantCity: "Visakhapatnam",
    restaurantArea: "MVP Colony",
    restaurantCuisine: "Mandi & Biryani",
    restaurantImage: "/images/restaurants/royal-mandi-house.webp",
    restaurantTime: "35–45 min",
    restaurantMinOrder: 249,
    restaurantDelivery: "Free delivery",
    restaurantRating: 4.5,
    restaurantReviews: 186,
    name: "Hyderabadi Biryani",
    desc: "Classic biryani with fragrant rice and rich spices.",
    price: 249,
    image: "/images/menu/hyderabadi-biryani.webp",
    rating: 4.7,
    ratingCount: 110,
    ratingSource: "preview",
    time: "25–35 min",
    tag: "Bestseller",
    veg: false,
    serves: "Serves 1",
    isActive: true,
    orderCount: 105,
    createdAt: null,
  },
];

const previewBanners = [
  {
    id: "preview-b1",
    title: "Mandi moments are better together",
    subtitle: "Bring everyone to the table with a delicious family platter.",
    imageUrl: "/images/menu/family-mandi-platter.webp",
    linkUrl: "/mandis",
  },
  {
    id: "preview-b2",
    title: "Taste the flavour of Arabia",
    subtitle: "Discover delicious mandi and grilled favourites.",
    imageUrl: "/images/menu/roasted-chicken-mandi.webp",
    linkUrl: "/mandis",
  },
  {
    id: "preview-b3",
    title: "Your favourite meals, all in one place",
    subtitle: "Explore biryani, mandi and more.",
    imageUrl: "/images/menu/hyderabadi-biryani.webp",
    linkUrl: "/mandis",
  },
];

export default async function HomePage() {
  const role = normalizeRole((await cookies()).get("hm-user-role")?.value);

  if (role === "admin") redirect("/overview");
  if (role === "restaurant") return <RestaurantDashboard />;
  if (role === "delivery") return <DeliveryDashboard />;

  // Preview mode is deliberately restricted to local development.
  const previewMode =
    process.env.NODE_ENV === "development" &&
    process.env.HOME_MANDI_PREVIEW === "true" &&
    !process.env.DATABASE_URL;

  let restaurants;
  let popularChoices;
  let mostRated;
  let banners;

  if (previewMode) {
    restaurants = previewRestaurants;
    popularChoices = previewDishes.slice(0, 4);
    mostRated = [...previewDishes].sort((a, b) => b.rating - a.rating).slice(0, 4);
    banners = previewBanners;
  } else {
    [restaurants, popularChoices, mostRated, banners] = await Promise.all([
      fetchRestaurants(),
      fetchPopularDishes(10),
      fetchMostRatedDishes(10),
      fetchBanners(),
    ]);
  }

  const topRestaurants = restaurants.slice(0, 8);
  const circleRestaurants = restaurants.slice(0, 12);
  const isEmpty =
    restaurants.length === 0 &&
    popularChoices.length === 0 &&
    mostRated.length === 0;

  return (
    <div className="pb-10 pt-[66px] sm:pb-16">
      {previewMode && (
        <div className="shell mt-2 rounded-lg border border-amber-400/40 bg-amber-50 px-3 py-2 text-center text-xs font-bold text-amber-900">
          Local preview mode — sample content, not live restaurant data.
        </div>
      )}

      {isEmpty && (
        <section className="shell mt-14 text-center">
          <p className="text-lg font-extrabold tracking-tight">No restaurants yet</p>
          <p className="pretty mx-auto mt-2 max-w-md text-sm font-medium text-soft">
            Once a restaurant joins Home Mandi, its menu will appear here.
          </p>
        </section>
      )}

      <BannerCarousel banners={banners} />

      {circleRestaurants.length > 0 && (
        <section aria-label="Our restaurants" className="shell mt-8 sm:mt-10">
          <ul className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:gap-5 sm:px-8 lg:mx-0 lg:justify-center lg:px-0">
            {circleRestaurants.map((r) => (
              <li key={r.slug} className="shrink-0 snap-start">
                <Link
                  href={`/restaurants/${r.slug}`}
                  className="group flex w-[72px] flex-col items-center gap-1.5"
                >
                  <span className="relative block h-16 w-16 overflow-hidden rounded-full border border-ink/10 transition-transform duration-300 group-hover:scale-105 sm:h-[72px] sm:w-[72px]">
                    <Image
                      src={r.image}
                      alt={r.name}
                      fill
                      sizes="72px"
                      className="object-cover"
                    />
                  </span>
                  <span className="w-full truncate text-center text-[11px] font-bold">
                    {r.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <RecommendationsRail />

      {popularChoices.length > 0 && (
        <section aria-label="Popular choices" className="shell mt-7 sm:mt-12">
          <SectionRow title="Popular choices" href="/mandis" />
          <div className={railCls}>
            {popularChoices.map((dish) => (
              <div
                key={dish.id}
                className="w-[54%] shrink-0 snap-center sm:w-[260px] lg:w-[272px]"
              >
                <DishCard dish={dish} compact />
              </div>
            ))}
          </div>
        </section>
      )}

      {mostRated.length > 0 && (
        <section aria-label="Most rated" className="shell mt-7 sm:mt-12">
          <SectionRow title="Most rated" href="/mandis" />
          <div className={railCls}>
            {mostRated.map((dish) => (
              <div
                key={dish.id}
                className="w-[54%] shrink-0 snap-center sm:w-[260px] lg:w-[272px]"
              >
                <DishCard dish={dish} compact />
              </div>
            ))}
          </div>
        </section>
      )}

      {topRestaurants.length > 0 && (
        <section aria-label="Popular restaurants" className="shell mt-7 sm:mt-12">
          <SectionRow title="Popular restaurants" href="/restaurants" />
          <div className={railCls}>
            {topRestaurants.map((restaurant) => (
              <div
                key={restaurant.slug}
                className="w-[80%] shrink-0 snap-center sm:w-[340px]"
              >
                <RestaurantCard restaurant={restaurant} compact />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
