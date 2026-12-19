"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Home-page search pill — submits into the mandis (dishes) explorer filter. */
export default function HomeSearch() {
  const [q, setQ] = useState("");
  const router = useRouter();

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const term = q.trim();
        router.push(term ? `/mandis?q=${encodeURIComponent(term)}` : "/mandis");
      }}
      className="flex items-center gap-2 rounded-full border border-ink/15 bg-card p-1.5 pl-4 transition-colors focus-within:border-accent/60"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="shrink-0 text-soft" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.8-3.8" />
      </svg>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search mandi, biryani, shawarma…"
        aria-label="Search kitchens"
        className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-soft"
      />
      <button
        type="submit"
        className="shrink-0 rounded-full bg-accent px-4 py-2.5 text-sm font-bold text-onaccent transition-transform hover:scale-[1.03] active:scale-95"
      >
        Search
      </button>
    </form>
  );
}
