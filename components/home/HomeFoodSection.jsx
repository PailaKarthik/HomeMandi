"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import DishCard from "@/components/cards/DishCard";
import { IconArrow } from "@/components/ui/icons";

const FILTERS = [
  { id: "ordered", label: "Most popular" },
  { id: "all", label: "Recommended" },
  { id: "rated", label: "Top rated" },
  { id: "veg", label: "Veg only" },
  { id: "budget", label: "Under ₹299" },
];

function applyFilter(dishes, id) {
  switch (id) {
    case "ordered":
      // Real popularity: times ordered (order_items), then rating.
      return [...dishes].sort(
        (a, b) => Number(b.orderCount || 0) - Number(a.orderCount || 0) || b.rating - a.rating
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

/**
 * Food section of the home page — kept separate from restaurants.
 * Filter chips re-sort the same swipeable dish rail.
 * No entrance/transform animations on the rail (they made it jostle
 * vertically while swiping); data-lenis-prevent stops Lenis from
 * hijacking touch inside the rail.
 */
export default function HomeFoodSection({ dishes }) {
  const [filter, setFilter] = useState("ordered");
  const visible = useMemo(() => applyFilter(dishes, filter), [dishes, filter]);

  return (
    <div>
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="text-lg font-extrabold tracking-tight sm:text-2xl">Most popular</h2>
        <Link
          href="/mandis"
          className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-accent hover:underline"
        >
          View all <IconArrow width={14} height={14} />
        </Link>
      </div>

      <div
        role="tablist"
        aria-label="Filter dishes"
        data-lenis-prevent
        className="no-scrollbar -mx-5 mb-3 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0"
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
              className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] font-bold transition-colors ${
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

      <div
        data-lenis-prevent
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:gap-4 sm:px-8 lg:mx-0 lg:px-0"
        aria-label={`${FILTERS.find((f) => f.id === filter)?.label} dishes, ${visible.length} items`}
      >
        {visible.map((dish) => (
          <div key={dish.id} className="w-[54%] shrink-0 snap-center sm:w-[260px] lg:w-[272px]">
            <DishCard dish={dish} compact />
          </div>
        ))}
      </div>
    </div>
  );
}
