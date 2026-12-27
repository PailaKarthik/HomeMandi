import RestaurantsExplorer from "@/components/explorers/RestaurantsExplorer";
import { fetchRestaurants } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mandis — Home Mandi",
  description: "Browse the demo mandi kitchens across Hyderabad, Secunderabad, Visakhapatnam, Srikakulam, Rajahmundry and Kakinada.",
};

export default async function RestaurantsPage() {
  const restaurants = await fetchRestaurants();
  const cities = [...new Set(restaurants.map((r) => r.city))];

  return (
    <section className="shell pb-20 pt-24 sm:pt-32">
      <div className="max-w-3xl">
        <p className="eyebrow">
          <span aria-hidden className="h-px w-8 bg-accent" /> All kitchens
        </p>
        <h1 className="balance mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
          Choose your{" "}
          <em className="font-display font-medium italic text-accent">clay oven</em>
        </h1>
        <p className="pretty mt-5 max-w-xl text-lg leading-relaxed text-soft">
          Eleven demo kitchens, one standard: slow fire, saffron rice, and a steel
          thali worth returning. Filter by city or search a craving.
        </p>
      </div>

      <div className="mt-12">
        <RestaurantsExplorer restaurants={restaurants} cities={cities} />
      </div>
    </section>
  );
}
