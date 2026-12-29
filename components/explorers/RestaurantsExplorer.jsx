"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/client/api-client";
import RestaurantCard from "@/components/cards/RestaurantCard";
import FilterSelect from "@/components/ui/FilterSelect";
import RatingRangeFilter from "@/components/ui/RatingRangeFilter";
import Reveal from "@/components/ui/Reveal";
import LoadMoreButton from "@/components/ui/LoadMoreButton";

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  );
}

export default function RestaurantsExplorer({ restaurants: initialRestaurants, nextCursor: initialCursor, hasMore: initialHasMore, cities = [] }) {
  const searchParams = useSearchParams();
  const [city, setCity] = useState("All");
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [debouncedQuery, setDebouncedQuery] = useState(() => searchParams.get("q") || "");
  const [ratingMin, setRatingMin] = useState(0);
  const [debouncedRating, setDebouncedRating] = useState(0);
  const [sort, setSort] = useState("rating");

  const [filtered, setFiltered] = useState(initialRestaurants || []);
  const [nextCursor, setNextCursor] = useState(initialCursor || null);
  const [hasMore, setHasMore] = useState(!!initialHasMore);
  const [fetching, setFetching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const requestRef = useRef(0);
  const bootedRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedRating(ratingMin), 250);
    return () => clearTimeout(t);
  }, [ratingMin]);

  const buildQueryString = useCallback((cursor) => {
    const qs = new URLSearchParams({ limit: "20" });
    if (debouncedQuery) qs.set("q", debouncedQuery);
    if (city !== "All") qs.set("city", city);
    if (debouncedRating > 0) qs.set("ratingMin", String(debouncedRating));
    qs.set("sort", sort);
    if (cursor) qs.set("cursor", cursor);
    return qs.toString();
  }, [debouncedQuery, city, debouncedRating, sort]);

  const fetchPage = useCallback(async (cursor, append) => {
    const reqId = ++requestRef.current;
    if (append) setLoadingMore(true); else setFetching(true);
    setError("");
    try {
      const data = await apiFetch(`/api/restaurants?${buildQueryString(cursor)}`);
      if (requestRef.current !== reqId) return;
      const pageRestaurants = data.restaurants || [];
      setFiltered((prev) => {
        if (!append) return pageRestaurants;
        const seen = new Set(prev.map((r) => r.id));
        return [...prev, ...pageRestaurants.filter((r) => !seen.has(r.id))];
      });
      setNextCursor(data.nextCursor || null);
      setHasMore(!!data.hasMore);
    } catch (err) {
      if (requestRef.current === reqId) setError(err.message || "Could not load restaurants. Please try again.");
    } finally {
      if (requestRef.current === reqId) { setFetching(false); setLoadingMore(false); }
    }
  }, [buildQueryString]);

  useEffect(() => {
    if (!bootedRef.current) { bootedRef.current = true; return; }
    fetchPage(null, false);
  }, [fetchPage]);

  const hasFilters = city !== "All" || ratingMin > 0 || sort !== "rating" || query.trim();

  return (
    <div>
      <div className="flex flex-col gap-2 sm:gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <FilterSelect
            label="City"
            value={city}
            defaultValue="All"
            onChange={setCity}
            options={["All", ...cities].map((c) => ({ value: c, label: c }))}
          />
          <RatingRangeFilter value={ratingMin} onChange={setRatingMin} />
          <FilterSelect
            label="Sort"
            value={sort}
            defaultValue="rating"
            onChange={setSort}
            align="right"
            options={[
              { value: "rating", label: "Top rated" },
              { value: "reviews", label: "Most reviews" },
              { value: "name", label: "Name A–Z" },
              { value: "min-order", label: "Minimum order" },
            ]}
          />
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
            className="w-full rounded-full border border-ink/15 bg-card py-2 pl-10 pr-4 text-[13px] font-medium outline-none transition-colors placeholder:text-soft/70 focus:border-accent/70 sm:py-2.5 sm:text-sm"
          />
        </label>
      </div>

      <div className="mt-3 flex items-center gap-3 sm:mt-4">
        <p aria-live="polite" className="text-[11px] font-semibold text-soft sm:text-xs">
          Showing <span className="font-bold text-ink">{filtered.length}</span> restaurants{hasMore ? " · more below" : ""}
          {city !== "All" && <> in <span className="text-accent">{city}</span></>}
          {fetching ? " · updating…" : ""}
        </p>
        {hasFilters && (
          <button type="button" onClick={() => { setCity("All"); setQuery(""); setRatingMin(0); setSort("rating"); }} className="text-xs font-bold text-accent hover:underline">
            Clear all filters
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>
      )}

      {filtered.length > 0 ? (
        <>
          {/* mobile: vertical stack of small cards */}
          <div className="mt-4 flex flex-col gap-2.5 sm:hidden" aria-label={`${filtered.length} restaurants`}>
            {filtered.map((restaurant) => (
              <RestaurantCard key={restaurant.slug} restaurant={restaurant} compact />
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

          <LoadMoreButton hasMore={hasMore} loading={loadingMore} onLoad={() => fetchPage(nextCursor, true)} label="Load more restaurants" />
        </>
      ) : !fetching ? (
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
      ) : null}
    </div>
  );
}
