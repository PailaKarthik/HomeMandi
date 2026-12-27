"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import DishCard from "@/components/cards/DishCard";
import Reveal from "@/components/ui/Reveal";

const FILTERS = [
  { id: "all", label: "Recommended" },
  { id: "ordered", label: "Mostly ordered" },
  { id: "rated", label: "Top rated" },
  { id: "veg", label: "Veg only" },
  { id: "budget", label: "Under ₹299" },
];

function applyFilter(dishes, id) {
  switch (id) {
    case "ordered":
      return [...dishes].sort(
        (a, b) => Number(b.tag === "Bestseller") - Number(a.tag === "Bestseller") || b.rating - a.rating
      );
    case "rated":
      return dishes.filter((d) => d.rating >= 4.7).sort((a, b) => b.rating - a.rating);
    case "veg":
      return dishes.filter((d) => d.veg);
    case "budget":
      return dishes.filter((d) => d.price < 300);
    default:
      return [...dishes].sort((a, b) => b.rating - a.rating);
  }
}

/** All-dishes browser for the dedicated Mandis page — search, filters + compact grid. */
export default function FoodExplorer({ dishes }) {
  const searchParams = useSearchParams();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applyFilter(dishes, filter).filter(
      (d) =>
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.desc.toLowerCase().includes(q) ||
        d.tag.toLowerCase().includes(q)
    );
  }, [dishes, filter, query]);

  return (
    <div>
      <div className="mb-4 flex max-w-md items-center gap-2 rounded-full border border-ink/15 bg-card px-4 py-2.5 transition-colors focus-within:border-accent/60">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="shrink-0 text-soft" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.8-3.8" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a dish…"
          aria-label="Search dishes"
          className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-soft"
        />
      </div>

      <div
        role="tablist"
        aria-label="Filter dishes"
        data-lenis-prevent
        className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0"
      >
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                active
                  ? "border-accent bg-accent text-onaccent"
                  : "border-ink/15 bg-card text-soft hover:border-accent/60 hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <p className="mt-5 text-sm font-semibold text-soft" aria-live="polite">
        Showing <span className="font-bold text-ink">{visible.length}</span> dishes
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {visible.map((dish, i) => (
          <Reveal key={dish.id} delay={Math.min(i % 4, 3) * 0.05} className="h-full min-w-0">
            <DishCard dish={dish} compact />
          </Reveal>
        ))}
      </div>
    </div>
  );
}
