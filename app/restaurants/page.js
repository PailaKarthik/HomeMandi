import RestaurantsExplorer from "@/components/explorers/RestaurantsExplorer";
import { fetchRestaurants } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Restaurants — Home Mandi",
  description: "Browse all restaurants. Filter by city or search for a dish.",
};

export default async function RestaurantsPage() {
  const restaurants = await fetchRestaurants();
  const cities = [...new Set(restaurants.map((r) => r.city))];

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="max-w-3xl">
        <p className="eyebrow">
          <span aria-hidden className="h-px w-8 bg-accent" /> All kitchens
        </p>
        <h1 className="balance mt-2 text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
          Restaurants
        </h1>
        <p className="pretty mt-5 max-w-xl text-lg leading-relaxed text-soft">
          {restaurants.length > 0
            ? `${restaurants.length} restaurant${restaurants.length === 1 ? "" : "s"} available. Filter by city or search for a dish.`
            : "Restaurants will appear here soon. Filter by city or search for a dish."}
        </p>
      </div>

      <div className="mt-6">
        <RestaurantsExplorer restaurants={restaurants} cities={cities} />
      </div>
    </section>
  );
}
