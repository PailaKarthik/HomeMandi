import { Suspense } from "react";
import FoodExplorer from "@/components/explorers/FoodExplorer";
import BackButton from "@/components/ui/BackButton";
import { fetchAllDishes } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mandis — Home Mandi",
  description: "All dishes from all restaurants. Filter by popularity, rating, veg or price.",
};

export default async function MandisPage() {
  const dishes = await fetchAllDishes();

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="flex items-center gap-3">
        <BackButton fallback="/" />
        <h1 className="text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
          All dishes
        </h1>
      </div>

      <div className="mt-6">
        <Suspense fallback={null}>
          <FoodExplorer dishes={dishes} />
        </Suspense>
      </div>
    </section>
  );
}
