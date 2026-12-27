"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import DishCard from "@/components/cards/DishCard";
import { IconArrow } from "@/components/ui/icons";

/**
 * "Recommendations" — dishes picked from the customer's own order
 * history by the backend scoring in /api/recommendations.
 * Renders nothing for guests, staff, or first-time buyers.
 */
export default function RecommendationsRail() {
  const { user } = useAuth();
  const [dishes, setDishes] = useState([]);

  useEffect(() => {
    if (user?.role !== "customer") return;
    let cancelled = false;
    (async () => {
      try {
        const data = await apiFetch("/api/recommendations");
        if (!cancelled) setDishes(data.recommendations || []);
      } catch {
        /* section simply stays hidden */
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  if (user?.role !== "customer" || dishes.length === 0) return null;

  return (
    <section aria-label="Recommendations" className="shell mt-7 sm:mt-12">
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="text-lg font-extrabold tracking-tight sm:text-2xl">Recommendations</h2>
        <Link href="/mandis" className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-accent hover:underline">
          View all <IconArrow width={14} height={14} />
        </Link>
      </div>
      <div
        data-lenis-prevent
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:gap-4 sm:px-8 lg:mx-0 lg:px-0"
      >
        {dishes.map((dish) => (
          <div key={dish.id} className="w-[54%] shrink-0 snap-center sm:w-[260px] lg:w-[272px]">
            <DishCard dish={dish} compact />
          </div>
        ))}
      </div>
    </section>
  );
}
