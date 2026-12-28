"use client";

/**
 * "Load more" for cursor-paginated lists: appends the next page instead
 * of re-rendering everything. Renders nothing when there is no more.
 */
export default function LoadMoreButton({ hasMore, loading, onLoad, label = "Load more" }) {
  if (!hasMore) return null;
  return (
    <div className="mt-6 flex justify-center">
      <button
        type="button"
        disabled={loading}
        onClick={onLoad}
        className="rounded-full border border-ink/20 bg-card px-6 py-3 text-sm font-bold transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
      >
        {loading ? "Loading…" : label}
      </button>
    </div>
  );
}
