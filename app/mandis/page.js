import { Suspense } from "react";
import FoodExplorer from "@/components/explorers/FoodExplorer";
import { fetchAllDishes } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mandis — Home Mandi",
  description: "Every dish across all live Home Mandi kitchens — filter by most ordered, top rated, veg or budget.",
};

export default async function MandisPage() {
  const dishes = await fetchAllDishes();

  return (
    <section className="shell pb-20 pt-24 sm:pt-32">
      <div className="max-w-2xl">
        <p className="eyebrow">
          <span aria-hidden className="h-px w-8 bg-accent" /> All dishes
        </p>
        <h1 className="balance mt-4 text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
          Mandis from every{" "}
          <em className="font-display font-medium italic text-accent">kitchen</em>
        </h1>
        <p className="pretty mt-4 max-w-xl text-base leading-relaxed text-soft sm:text-lg">
          Platters, kebabs, biryani and more — pick a filter and dig in.
        </p>
      </div>

      <div className="mt-10">
        <Suspense fallback={null}>
          <FoodExplorer dishes={dishes} />
        </Suspense>
      </div>
    </section>
  );
}
