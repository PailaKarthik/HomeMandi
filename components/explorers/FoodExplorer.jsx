"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/client/api-client";
import DishCard from "@/components/cards/DishCard";
import FilterSelect from "@/components/ui/FilterSelect";
import PriceRangeFilter from "@/components/ui/PriceRangeFilter";
import RatingRangeFilter from "@/components/ui/RatingRangeFilter";
import LoadMoreButton from "@/components/ui/LoadMoreButton";

const SORTS = [
  { id: "popular", label: "Most popular" },
  { id: "rating", label: "Top rated" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
];
const SORT_API = { popular: "popular", rating: "rating", "price-asc": "price_low", "price-desc": "price_high" };

/**
 * All-dishes browser for /mandis: search (right side on laptop, like
 * /restaurants) + combinable filters (veg/non-veg, typed price range,
 * rating slider, city, sort). Filtering runs on the server via
 * GET /api/mandis with cursor pagination — the server renders the
 * first page, "Load more" appends the next cursor page. Dishes stack
 * vertically — a 2-column grid of small cards on mobile, wider grid
 * on larger screens.
 */
export default function FoodExplorer({ dishes: initialDishes, nextCursor: initialCursor, hasMore: initialHasMore, cities = [] }) {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [debouncedQuery, setDebouncedQuery] = useState(() => searchParams.get("q") || "");
  const [type, setType] = useState("all"); // all | veg | nonveg
  const [priceMin, setPriceMin] = useState(null); // typed by user (₹)
  const [priceMax, setPriceMax] = useState(null); // typed by user (₹)
  const [ratingMin, setRatingMin] = useState(0); // slider limit 0–5 (UI state, live while dragging)
  const [debouncedRating, setDebouncedRating] = useState(0); // sent to the API
  const [city, setCity] = useState("All");
  const [sort, setSort] = useState("popular");

  const [visible, setVisible] = useState(initialDishes || []);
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
    const qs = new URLSearchParams({ limit: "16" });
    if (debouncedQuery) qs.set("q", debouncedQuery);
    if (type !== "all") qs.set("veg", type);
    if (priceMin != null) qs.set("minPrice", String(priceMin));
    if (priceMax != null) qs.set("maxPrice", String(priceMax));
    if (debouncedRating > 0) qs.set("ratingMin", String(debouncedRating));
    if (city !== "All") qs.set("city", city);
    qs.set("sort", SORT_API[sort] || "popular");
    if (cursor) qs.set("cursor", cursor);
    return qs.toString();
  }, [debouncedQuery, type, priceMin, priceMax, debouncedRating, city, sort]);

  const fetchPage = useCallback(async (cursor, append) => {
    const reqId = ++requestRef.current;
    if (append) setLoadingMore(true); else setFetching(true);
    setError("");
    try {
      const data = await apiFetch(`/api/mandis?${buildQueryString(cursor)}`);
      if (requestRef.current !== reqId) return; // stale response — a newer filter fetch won
      const pageDishes = data.dishes || [];
      setVisible((prev) => {
        if (!append) return pageDishes;
        const seen = new Set(prev.map((d) => d.id));
        return [...prev, ...pageDishes.filter((d) => !seen.has(d.id))];
      });
      setNextCursor(data.nextCursor || null);
      setHasMore(!!data.hasMore);
    } catch (err) {
      if (requestRef.current === reqId) setError(err.message || "Could not load dishes. Please try again.");
    } finally {
      if (requestRef.current === reqId) { setFetching(false); setLoadingMore(false); }
    }
  }, [buildQueryString]);

  // Refetch page 1 whenever the (debounced) filters change. The first
  // run is skipped: the server already rendered page 1 for these filters.
  useEffect(() => {
    if (!bootedRef.current) { bootedRef.current = true; return; }
    fetchPage(null, false);
  }, [fetchPage]);

  const hasFilters =
    type !== "all" || priceMin != null || priceMax != null || ratingMin > 0 || city !== "All" || sort !== "popular" || query.trim();

  const clearAll = () => {
    setQuery(""); setType("all"); setPriceMin(null); setPriceMax(null);
    setRatingMin(0); setCity("All"); setSort("popular");
  };

  return (
    <div>
      {/* filters left, search right on laptop (same layout as /restaurants) */}
      <div className="flex flex-col gap-2 sm:gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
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
            className="w-full rounded-full border border-ink/15 bg-card py-2 pl-10 pr-4 text-[13px] font-medium outline-none transition-colors placeholder:text-soft/70 focus:border-accent/70 sm:py-2.5 sm:text-sm"
          />
        </label>
      </div>

      <div className="mt-3 flex items-center gap-3 sm:mt-4">
        <p className="text-[11px] font-semibold text-soft sm:text-xs" aria-live="polite">
          Showing <span className="font-bold text-ink">{visible.length}</span> dishes{hasMore ? " · more below" : ""}
          {fetching ? " · updating…" : ""}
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

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>
      )}

      {visible.length === 0 && !fetching ? (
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

      <LoadMoreButton hasMore={hasMore} loading={loadingMore} onLoad={() => fetchPage(nextCursor, true)} label="Load more dishes" />
    </div>
  );
}
