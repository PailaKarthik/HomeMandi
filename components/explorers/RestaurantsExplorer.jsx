"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import RestaurantCard from "@/components/cards/RestaurantCard";
import Reveal from "@/components/ui/Reveal";

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  );
}

const chipCls = (active) =>
  `shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
    active ? "border-accent bg-accent text-onaccent" : "border-ink/15 bg-card text-soft hover:border-accent/60 hover:text-ink"
  }`;

export default function RestaurantsExplorer({ restaurants, cities }) {
  const searchParams = useSearchParams();
  const [city, setCity] = useState("All");
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [ratingMin, setRatingMin] = useState(0);
  const [sort, setSort] = useState("rating");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = restaurants.filter((r) => {
      const inCity = city === "All" || r.city === city;
      const matches =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.area.toLowerCase().includes(q);
      return inCity && matches && r.rating >= ratingMin;
    });
    switch (sort) {
      case "reviews": return list.sort((a, b) => b.reviews - a.reviews);
      case "name": return list.sort((a, b) => a.name.localeCompare(b.name));
      case "min-order": return list.sort((a, b) => a.minOrder - b.minOrder);
      default: return list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    }
  }, [restaurants, city, query, ratingMin, sort]);

  const hasFilters = city !== "All" || ratingMin > 0 || sort !== "rating" || query.trim();

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-5 flex gap-1.5 overflow-x-auto no-scrollbar px-5 pb-1 sm:mx-0 sm:px-0 lg:min-w-0">
          {["All", ...cities].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              aria-pressed={city === c}
              className={chipCls(city === c)}
            >
              {c}
            </button>
          ))}
        </div>

        <label className="relative block w-full shrink-0 lg:w-72">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft">
            <SearchIcon />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            placeholder="Search restaurants…"
            aria-label="Search restaurants"
            className="w-full rounded-full border border-ink/15 bg-card py-2.5 pl-10 pr-4 text-sm font-medium outline-none transition-colors placeholder:text-soft/70 focus:border-accent/70"
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wide text-soft">Rating</span>
          {[{ v: 0, l: "Any" }, { v: 4.5, l: "4.5+" }, { v: 4.7, l: "4.7+" }].map((r) => (
            <button key={r.l} type="button" aria-pressed={ratingMin === r.v} onClick={() => setRatingMin(r.v)} className={chipCls(ratingMin === r.v)}>{r.l}</button>
          ))}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wide text-soft">Sort</span>
          {[{ v: "rating", l: "Top rated" }, { v: "reviews", l: "Most reviews" }, { v: "name", l: "Name A–Z" }, { v: "min-order", l: "Min order" }].map((s) => (
            <button key={s.v} type="button" aria-pressed={sort === s.v} onClick={() => setSort(s.v)} className={chipCls(sort === s.v)}>{s.l}</button>
          ))}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <p aria-live="polite" className="text-xs font-semibold text-soft">
          Showing <span className="font-bold text-ink">{filtered.length}</span> of {restaurants.length} restaurants
          {city !== "All" && <> in <span className="text-accent">{city}</span></>}
        </p>
        {hasFilters && (
          <button type="button" onClick={() => { setCity("All"); setQuery(""); setRatingMin(0); setSort("rating"); }} className="text-xs font-bold text-accent hover:underline">
            Clear all filters
          </button>
        )}
      </div>

      {filtered.length > 0 ? (
        <>
          {/* mobile: one horizontal snap rail of small cards */}
          <div
            data-lenis-prevent
            className="no-scrollbar -mx-5 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:hidden"
            aria-label={`${filtered.length} restaurants`}
          >
            {filtered.map((restaurant) => (
              <div key={restaurant.slug} className="w-[82%] shrink-0 snap-start">
                <RestaurantCard restaurant={restaurant} compact />
              </div>
            ))}
          </div>
          {/* sm+: grid of full cards */}
          <div className="mt-6 hidden gap-4 sm:grid sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((restaurant, i) => (
              <Reveal key={restaurant.slug} delay={(i % 3) * 0.07} className="h-full">
                <RestaurantCard restaurant={restaurant} />
              </Reveal>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-[28px] border border-dashed border-ink/20 bg-surface px-6 py-16 text-center">
          <div className="flex flex-col items-center">
            <div className="mb-1 flex items-end gap-2">
              <span className="steam-line" />
              <span className="steam-line" style={{ animationDelay: "0.4s", height: 30 }} />
              <span className="steam-line" style={{ animationDelay: "0.8s" }} />
            </div>
            <div className="h-2.5 w-24 rounded-full bg-accent" />
            <div className="h-11 w-32 rounded-b-[999px] rounded-t-md bg-gradient-to-b from-gold to-flame/70" />
          </div>
          <p className="text-lg font-extrabold">No restaurants found</p>
          <p className="pretty max-w-sm text-sm leading-relaxed text-soft">
            Try a different city or clear your search.
          </p>
          <button
            type="button"
            onClick={() => {
              setCity("All");
              setQuery("");
              setRatingMin(0);
              setSort("rating");
            }}
            className="mt-2 rounded-full bg-accent px-6 py-3 text-sm font-extrabold text-onaccent shadow-glow transition-transform hover:scale-[1.03] active:scale-95"
          >
            Show all kitchens
          </button>
        </div>
      )}
    </div>
  );
}
