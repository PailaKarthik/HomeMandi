import RestaurantsExplorer from "@/components/explorers/RestaurantsExplorer";
import { fetchRestaurantsCursorPage, fetchRestaurantCities } from "@/lib/server/catalog";
import BackButton from "@/components/ui/BackButton";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Restaurants — Home Mandi",
  description: "Browse all restaurants. Filter by city or search for a dish.",
};

/** First cursor page renders on the server; the explorer loads more via /api/restaurants. */
export default async function RestaurantsPage({ searchParams }) {
  const sp = await searchParams;
  const q = (sp?.q || "").trim();
  const [page, cities] = await Promise.all([
    fetchRestaurantsCursorPage({ q, limit: 20 }),
    fetchRestaurantCities().catch(() => []),
  ]);

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="flex items-center gap-3">
        <BackButton fallback="/" />
        <h1 className="text-[26px] font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
          Restaurants
        </h1>
      </div>

      <div className="mt-4 sm:mt-6">
        <RestaurantsExplorer
          restaurants={page.restaurants}
          nextCursor={page.nextCursor}
          hasMore={page.hasMore}
          cities={cities}
        />
      </div>
    </section>
  );
}
