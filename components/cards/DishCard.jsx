"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { useCart } from "@/providers/CartProvider";
import { IconCheck, IconClock, IconPlus, IconStar } from "@/components/ui/icons";
import { formatINR } from "@/lib/domain/format";

/** Compact formal dish card — small rectangle, serif name, quiet Add button. */
export default function DishCard({ dish, compact = false }) {
  const { addDish, lastAddedId } = useCart();
  const justAdded = lastAddedId === dish.id;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[18px] border border-ink/10 bg-card transition-colors duration-300 hover:border-accent/50 sm:rounded-[20px]">
      <div className={`relative overflow-hidden bg-surface ${compact ? "aspect-[16/9]" : "aspect-[16/10]"}`}>
        <Image
          src={dish.image}
          alt={dish.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 300px"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <span
          className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-[4px] bg-white/90 sm:right-4 sm:top-4"
          aria-label={dish.veg ? "Vegetarian" : "Non-vegetarian"}
        >
          <span
            className={`grid h-3.5 w-3.5 place-items-center rounded-[2px] border ${
              dish.veg ? "border-green-600" : "border-red-500"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${dish.veg ? "bg-green-600" : "bg-red-500"}`} />
          </span>
        </span>
      </div>

      <div className={compact ? "flex flex-1 flex-col p-3" : "flex flex-1 flex-col p-4 sm:p-5"}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-accent sm:text-[10px]">{dish.tag}</p>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold sm:text-xs">
            <span className="text-amber-500">
              <IconStar />
            </span>
            {dish.rating.toFixed(1)}
          </span>
        </div>

        <h3
          className={
            compact
              ? "mt-1.5 truncate font-display text-[16px] font-semibold leading-snug tracking-tight"
              : "mt-2 line-clamp-2 min-h-[46px] font-display text-[17px] font-semibold leading-snug tracking-tight sm:mt-2.5 sm:line-clamp-1 sm:min-h-0 sm:text-[20px]"
          }
        >
          {dish.name}
        </h3>
        {!compact && (
          <p className="pretty mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-soft sm:mt-2 sm:min-h-[44px] sm:text-sm">
            {dish.desc}
          </p>
        )}

        <div className="mt-auto">
          {!compact && (
            <div className="mt-4 flex items-center gap-3 border-t border-ink/10 pt-3.5 text-[11px] font-semibold text-soft sm:mt-5 sm:gap-4 sm:pt-4 sm:text-xs">
              <span className="inline-flex items-center gap-1.5">
                <IconClock width={14} height={14} /> {dish.time}
              </span>
              <span className="hidden sm:inline">{dish.serves}</span>
              <span className="hidden sm:inline">{dish.veg ? "Vegetarian" : "Non-veg"}</span>
            </div>
          )}

          <div className={compact ? "mt-2 flex items-end justify-between gap-3" : "mt-3.5 flex items-end justify-between gap-3 sm:mt-4"}>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-soft">Price</p>
              <p className="mt-0.5 text-base font-bold tracking-tight sm:text-lg">
                {formatINR(dish.price)}
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => addDish(dish)}
              aria-label={`Add ${dish.name} to basket`}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors sm:px-4 sm:text-[13px] ${
                justAdded
                  ? "border-ink bg-ink text-canvas"
                  : "border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-canvas"
              }`}
            >
              {justAdded ? <IconCheck width={15} height={15} /> : <IconPlus width={15} height={15} />}
              {justAdded ? "Added" : "Add"}
            </motion.button>
          </div>
        </div>
      </div>
    </article>
  );
}
