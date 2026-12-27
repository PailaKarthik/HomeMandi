import RestaurantsExplorer from "@/components/explorers/RestaurantsExplorer";
import { fetchRestaurants } from "@/lib/server/catalog";
import BackButton from "@/components/ui/BackButton";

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
      <div className="flex items-center gap-3">
        <BackButton fallback="/" />
        <h1 className="text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
          Restaurants
        </h1>
      </div>

      <div className="mt-6">
        <RestaurantsExplorer restaurants={restaurants} cities={cities} />
      </div>
    </section>
  );
}
