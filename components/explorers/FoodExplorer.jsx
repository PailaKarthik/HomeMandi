"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import DishCard from "@/components/cards/DishCard";
import FilterSelect from "@/components/ui/FilterSelect";
import PriceRangeFilter from "@/components/ui/PriceRangeFilter";
import RatingRangeFilter from "@/components/ui/RatingRangeFilter";

const SORTS = [
  { id: "popular", label: "Most popular" },
  { id: "rating", label: "Top rated" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
];

/**
 * All-dishes browser for /mandis: search (right side on laptop, like
 * /restaurants) + combinable filters (veg/non-veg, typed price range,
 * rating slider, city, sort). Dishes stack vertically — a 2-column
 * grid of small cards on mobile, wider grid on larger screens.
 */
export default function FoodExplorer({ dishes }) {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [type, setType] = useState("all"); // all | veg | nonveg
  const [priceMin, setPriceMin] = useState(null); // typed by user (₹)
  const [priceMax, setPriceMax] = useState(null); // typed by user (₹)
  const [ratingMin, setRatingMin] = useState(0); // slider limit 0–5
  const [city, setCity] = useState("All");
  const [sort, setSort] = useState("popular");

  const cities = useMemo(() => [...new Set(dishes.map((d) => d.restaurantCity).filter(Boolean))], [dishes]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = dishes.filter(
      (d) =>
        (type === "all" || (type === "veg" ? d.veg : !d.veg)) &&
        (priceMin == null || d.price >= priceMin) &&
        (priceMax == null || d.price <= priceMax) &&
        d.rating >= ratingMin &&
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
  }, [dishes, query, type, priceMin, priceMax, ratingMin, city, sort]);

  const hasFilters =
    type !== "all" || priceMin != null || priceMax != null || ratingMin > 0 || city !== "All" || sort !== "popular" || query.trim();

  const clearAll = () => {
    setQuery(""); setType("all"); setPriceMin(null); setPriceMax(null);
    setRatingMin(0); setCity("All"); setSort("popular");
  };

  return (
    <div>
      {/* filters left, search right on laptop (same layout as /restaurants) */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            label="Type"
            value={type}
            defaultValue="all"
            onChange={setType}
            options={[{ value: "all", label: "All" }, { value: "veg", label: "Veg" }, { value: "nonveg", label: "Non-veg" }]}
          />
          <PriceRangeFilter
            min={priceMin}
            max={priceMax}
            onChange={(lo, hi) => { setPriceMin(lo); setPriceMax(hi); }}
          />
          <RatingRangeFilter value={ratingMin} onChange={setRatingMin} />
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

        <label className="relative block w-full shrink-0 lg:w-72">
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
      </div>

      <div className="mt-4 flex items-center gap-3">
        <p className="text-xs font-semibold text-soft" aria-live="polite">
          Showing <span className="font-bold text-ink">{visible.length}</span> dishes
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={clearAll}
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
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label={`${visible.length} dishes`}>
          {visible.map((dish) => (
            <DishCard key={dish.id} dish={dish} compact />
          ))}
        </div>
      )}
    </div>
  );
}
