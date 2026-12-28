"use client";

/**
 * Rating filter — just one horizontal bar. Drag it to set the minimum
 * rating (0–5, applies live). The value chip shows the current limit;
 * the small × clears back to "any rating". No dropdown, no extra text.
 * Responsive: the track stretches to its row on every screen size.
 */
export default function RatingRangeFilter({ value, onChange }) {
  const num = Number(value) || 0;
  const isDefault = num === 0;

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-ink/15 bg-card px-3.5 py-2 sm:flex-none sm:gap-3 sm:px-4">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" className="shrink-0 text-amber-500" aria-hidden>
        <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1L7.3 14 2.5 9.4l6.6-.9z" />
      </svg>
      <input
        type="range"
        min="0"
        max="5"
        step="0.1"
        value={num}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Minimum rating"
        className="h-1.5 min-w-0 flex-1 cursor-pointer accent-amber-500 sm:w-32 sm:flex-none lg:w-36"
      />
      <span className={`shrink-0 text-xs font-extrabold tabular-nums ${isDefault ? "text-soft" : "text-accent"}`}>
        {isDefault ? "Rating" : `${num.toFixed(1)}+`}
      </span>
      {!isDefault && (
        <button
          type="button"
          onClick={() => onChange(0)}
          aria-label="Clear rating filter"
          className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink/10 text-[11px] font-extrabold leading-none text-soft transition-colors hover:bg-accent hover:text-onaccent"
        >
          ×
        </button>
      )}
    </div>
  );
}
