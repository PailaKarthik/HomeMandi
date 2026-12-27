import { Suspense } from "react";
import FoodExplorer from "@/components/explorers/FoodExplorer";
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
      <div className="max-w-2xl">
        <p className="eyebrow">
          <span aria-hidden className="h-px w-8 bg-accent" /> All dishes
        </p>
        <h1 className="balance mt-2 text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
          All dishes
        </h1>
        <p className="pretty mt-4 max-w-xl text-base leading-relaxed text-soft sm:text-lg">
          Mandi, biryani, kebabs and more from every restaurant. Use the filters to find what you like.
        </p>
      </div>

      <div className="mt-6">
        <Suspense fallback={null}>
          <FoodExplorer dishes={dishes} />
        </Suspense>
      </div>
    </section>
  );
}
