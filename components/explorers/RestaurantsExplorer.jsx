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

export default function RestaurantsExplorer({ restaurants, cities }) {
  const searchParams = useSearchParams();
  const [city, setCity] = useState("All");
  const [query, setQuery] = useState(() => searchParams.get("q") || "");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return restaurants.filter((r) => {
      const inCity = city === "All" || r.city === city;
      const matches =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.area.toLowerCase().includes(q);
      return inCity && matches;
    });
  }, [restaurants, city, query]);

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-5 flex gap-2 overflow-x-auto no-scrollbar px-5 pb-1 sm:mx-0 sm:px-0 lg:min-w-0">
          {["All", ...cities].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              aria-pressed={city === c}
              className={`shrink-0 rounded-full border px-4 py-2.5 text-sm font-extrabold transition-all active:scale-95 ${
                city === c
                  ? "border-transparent bg-accent text-onaccent shadow-glow"
                  : "border-ink/15 bg-surface text-soft hover:border-accent/60 hover:text-ink"
              }`}
              style={{ paddingLeft: 18, paddingRight: 18 }}
            >
              {c}
            </button>
          ))}
        </div>

        <label className="relative block w-full shrink-0 lg:w-80">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-soft">
            <SearchIcon />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            placeholder="Search kitchens, areas, cuisines…"
            aria-label="Search kitchens"
            className="w-full rounded-full border border-ink/15 bg-card py-3.5 pl-11 pr-4 text-sm font-semibold shadow-soft outline-none transition-colors placeholder:text-soft/70 focus:border-accent/70"
          />
        </label>
      </div>

      <p aria-live="polite" className="mt-6 text-sm font-bold text-soft">
        Showing <span className="text-ink">{filtered.length}</span> of {restaurants.length} demo kitchens
        {city !== "All" && <> in <span className="text-accent">{city}</span></>}
      </p>

      {filtered.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((restaurant, i) => (
            <Reveal key={restaurant.slug} delay={(i % 3) * 0.07} className="h-full">
              <RestaurantCard restaurant={restaurant} />
            </Reveal>
          ))}
        </div>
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
          <p className="text-lg font-extrabold">No kitchens match that craving</p>
          <p className="pretty max-w-sm text-sm leading-relaxed text-soft">
            Try a different city or clear your search — the clay oven is always on somewhere.
          </p>
          <button
            type="button"
            onClick={() => {
              setCity("All");
              setQuery("");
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
