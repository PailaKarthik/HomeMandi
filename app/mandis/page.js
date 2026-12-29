import { Suspense } from "react";
import FoodExplorer from "@/components/explorers/FoodExplorer";
import BackButton from "@/components/ui/BackButton";
import { fetchDishesCursorPage, fetchRestaurantCities } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mandis — Home Mandi",
  description: "All dishes from all restaurants. Filter by popularity, rating, veg or price.",
};

/** First cursor page renders on the server; the explorer loads more via /api/mandis. */
export default async function MandisPage({ searchParams }) {
  const sp = await searchParams;
  const q = (sp?.q || "").trim();
  const [page, cities] = await Promise.all([
    fetchDishesCursorPage({ q, limit: 16 }),
    fetchRestaurantCities().catch(() => []),
  ]);

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="flex items-center gap-3">
        <BackButton fallback="/" />
        <h1 className="text-[26px] font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
          All dishes
        </h1>
      </div>

      <div className="mt-4 sm:mt-6">
        <Suspense fallback={null}>
          <FoodExplorer
            dishes={page.dishes}
            nextCursor={page.nextCursor}
            hasMore={page.hasMore}
            cities={cities}
          />
        </Suspense>
      </div>
    </section>
  );
}
