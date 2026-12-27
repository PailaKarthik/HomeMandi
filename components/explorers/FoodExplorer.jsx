"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import DishCard from "@/components/cards/DishCard";
import FilterSelect from "@/components/ui/FilterSelect";

const PRICE_FILTERS = [
  { id: "any", label: "Any price", test: () => true },
  { id: "u199", label: "Under ₹199", test: (d) => d.price < 199 },
  { id: "199-299", label: "₹199–299", test: (d) => d.price >= 199 && d.price <= 299 },
  { id: "299-499", label: "₹299–499", test: (d) => d.price >= 299 && d.price <= 499 },
  { id: "a499", label: "₹499+", test: (d) => d.price > 499 },
];

const RATING_FILTERS = [
  { id: "any", label: "Any rating", min: 0 },
  { id: "45", label: "4.5+", min: 4.5 },
  { id: "47", label: "4.7+", min: 4.7 },
];

const SORTS = [
  { id: "popular", label: "Most popular" },
  { id: "rating", label: "Top rated" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
];

{}

/**
 * All-dishes browser for /mandis: search + combinable filters
 * (veg/non-veg, price, rating, city, sort). On mobile the dishes are
 * one horizontal snap rail (short page, side-swipe); desktop is a grid.
 */
export default function FoodExplorer({ dishes }) {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [type, setType] = useState("all"); // all | veg | nonveg
  const [priceId, setPriceId] = useState("any");
  const [ratingId, setRatingId] = useState("any");
  const [city, setCity] = useState("All");
  const [sort, setSort] = useState("popular");

  const cities = useMemo(() => [...new Set(dishes.map((d) => d.restaurantCity).filter(Boolean))], [dishes]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const price = PRICE_FILTERS.find((p) => p.id === priceId) || PRICE_FILTERS[0];
    const rating = RATING_FILTERS.find((r) => r.id === ratingId) || RATING_FILTERS[0];
    const list = dishes.filter(
      (d) =>
        (type === "all" || (type === "veg" ? d.veg : !d.veg)) &&
        price.test(d) &&
        d.rating >= rating.min &&
        (city === "All" || d.restaurantCity === city) &&
        (!q ||
          d.name.toLowerCase().includes(q) ||
          d.desc.toLowerCase().includes(q) ||
          d.tag.toLowerCase().includes(q) ||
          (d.restaurantName || "").toLowerCase().includes(q))
    );
    switch (sort) {
      case "rating": return list.sort((a, b) => b.rating - a.rating);
      case "price-asc": return list.sort((a, b) => a.price - b.price);
      case "price-desc": return list.sort((a, b) => b.price - a.price);
      default: return list.sort((a, b) => Number(b.orderCount || 0) - Number(a.orderCount || 0) || b.rating - a.rating);
    }
  }, [dishes, query, type, priceId, ratingId, city, sort]);

  const hasFilters = type !== "all" || priceId !== "any" || ratingId !== "any" || city !== "All" || sort !== "popular" || query.trim();

  return (
    <div>
      <label className="relative block max-w-md">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.8-3.8" />
          </svg>
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search dishes or restaurants…"
          aria-label="Search dishes"
          className="w-full rounded-full border border-ink/15 bg-card py-2.5 pl-10 pr-4 text-sm font-medium outline-none transition-colors placeholder:text-soft/70 focus:border-accent/70"
        />
      </label>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <FilterSelect
          label="Type"
          value={type}
          defaultValue="all"
          onChange={setType}
          options={[{ value: "all", label: "All" }, { value: "veg", label: "Veg" }, { value: "nonveg", label: "Non-veg" }]}
        />
        <FilterSelect
          label="Price"
          value={priceId}
          defaultValue="any"
          onChange={setPriceId}
          options={PRICE_FILTERS.map((p) => ({ value: p.id, label: p.label }))}
        />
        <FilterSelect
          label="Rating"
          value={ratingId}
          defaultValue="any"
          onChange={setRatingId}
          options={RATING_FILTERS.map((r) => ({ value: r.id, label: r.label }))}
        />
        {cities.length > 1 && (
          <FilterSelect
            label="City"
            value={city}
            defaultValue="All"
            onChange={setCity}
            options={["All", ...cities].map((c) => ({ value: c, label: c }))}
          />
        )}
        <FilterSelect
          label="Sort"
          value={sort}
          defaultValue="popular"
          onChange={setSort}
          align="right"
          options={SORTS.map((s) => ({ value: s.id, label: s.label }))}
        />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <p className="text-xs font-semibold text-soft" aria-live="polite">
          Showing <span className="font-bold text-ink">{visible.length}</span> dishes
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={() => { setQuery(""); setType("all"); setPriceId("any"); setRatingId("any"); setCity("All"); setSort("popular"); }}
            className="text-xs font-bold text-accent hover:underline"
          >
            Clear all filters
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="mt-4 rounded-[16px] border border-dashed border-ink/20 bg-card px-5 py-10 text-center text-sm font-semibold text-soft">
          No dishes match these filters. Try clearing them.
        </p>
      ) : (
        <div
          data-lenis-prevent
          className="no-scrollbar -mx-5 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4"
          aria-label={`${visible.length} dishes`}
        >
          {visible.map((dish) => (
            <div key={dish.id} className="w-[58%] shrink-0 snap-start sm:w-auto">
              <DishCard dish={dish} compact />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
