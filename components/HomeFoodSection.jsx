"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import DishCard from "./DishCard";
import Reveal from "./Reveal";
import { IconArrow } from "./icons";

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

/**
 * Food section of the home page — kept separate from restaurants.
 * Filter chips re-sort the same swipeable dish rail.
 */
export default function HomeFoodSection({ dishes }) {
  const [filter, setFilter] = useState("all");
  const visible = useMemo(() => applyFilter(dishes, filter), [dishes, filter]);

  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="text-lg font-extrabold tracking-tight sm:text-2xl">Mandis you&apos;ll love</h2>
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
        className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto scroll-smooth px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0"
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

      <motion.div
        key={filter}
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0"
        aria-label={`${FILTERS.find((f) => f.id === filter)?.label} dishes, ${visible.length} items`}
      >
        {visible.map((dish, i) => (
          <Reveal key={dish.id} delay={Math.min(i, 3) * 0.05} className="h-full w-[54%] shrink-0 snap-center sm:w-[260px] lg:w-[272px]">
            <DishCard dish={dish} compact />
          </Reveal>
        ))}
      </motion.div>
    </div>
  );
}
