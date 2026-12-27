"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { IconSearch } from "@/components/ui/icons";
import { formatINR } from "@/lib/domain/format";

const DEBOUNCE_MS = 350;
const MIN_CHARS = 2;

/**
 * Live navbar search with balanced API use:
 * - waits for a typing pause (debounce) before calling /api/search
 * - aborts stale in-flight requests (only the latest query wins)
 * - caches results per term for the session (re-typing is instant)
 * - shows skeleton rows in the dropdown while fetching — never a
 *   full-screen loader
 * Enter submits to the full mandis explorer; clicking a suggestion
 * opens that dish's kitchen; arrow keys + Enter navigate suggestions.
 */
export default function NavbarSearch({ className = "", autoFocus = false, onSubmitted }) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [activeIdx, setActiveIdx] = useState(-1);

  const cacheRef = useRef(new Map());
  const abortRef = useRef(null);
  const timerRef = useRef(null);
  const inputRef = useRef(null);

  // Close on navigation (e.g. after submitting or clicking a result).
  useEffect(() => {
    setOpen(false);
    setActiveIdx(-1);
    if (pathname !== "/mandis") setQuery("");
  }, [pathname]);

  useEffect(() => {
    const term = query.trim();
    if (term.length < MIN_CHARS) {
      setResults([]);
      setLoading(false);
      setOpen(false);
      return;
    }
    const cached = cacheRef.current.get(term.toLowerCase());
    if (cached) {
      setResults(cached);
      setLoading(false);
      setOpen(true);
      setActiveIdx(-1);
      return;
    }
    setLoading(true);
    timerRef.current = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
        const data = await res.json();
        const list = data.results || [];
        cacheRef.current.set(term.toLowerCase(), list);
        setResults(list);
        setOpen(true);
        setActiveIdx(-1);
      } catch (err) {
        if (err?.name !== "AbortError") setResults([]);
      } finally {
        setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timerRef.current);
  }, [query]);

  useEffect(() => () => {
    clearTimeout(timerRef.current);
    abortRef.current?.abort();
  }, []);

  // ⌘K / Ctrl+K jumps straight into search from anywhere on the page.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goToDish = (dish) => {
    setOpen(false);
    onSubmitted?.();
    if (dish?.restaurantSlug) router.push(`/restaurants/${dish.restaurantSlug}`);
  };

  const submit = (e) => {
    e.preventDefault();
    if (activeIdx >= 0 && results[activeIdx]) return goToDish(results[activeIdx]);
    const term = query.trim();
    setOpen(false);
    onSubmitted?.();
    router.push(term ? `/mandis?q=${encodeURIComponent(term)}` : "/mandis");
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") { setOpen(false); setActiveIdx(-1); return; }
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIdx((i) => Math.min(i + 1, results.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActiveIdx((i) => Math.max(i - 1, -1)); }
  };

  const showPanel = open && (loading || results.length > 0 || query.trim().length >= MIN_CHARS);

  return (
    <div className={`relative ${className}`}>
      <form
        role="search"
        onSubmit={submit}
        className="group flex h-10 items-center gap-2 rounded-full border border-ink/15 bg-card/70 px-3.5 transition-all duration-200 hover:border-accent/35 focus-within:border-accent/60 focus-within:shadow-[0_0_0_4px_rgb(var(--accent)/0.14)]"
      >
        <IconSearch width={17} height={17} className="shrink-0 text-soft transition-colors group-focus-within:text-accent" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (results.length > 0 || loading) setOpen(true); }}
          onKeyDown={onKeyDown}
          placeholder="Search mandi, biryani, shawarma…"
          aria-label="Search dishes"
          aria-expanded={showPanel}
          className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-soft"
        />
        {loading ? (
          <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-ink/15 border-t-accent" aria-hidden />
        ) : (
          <kbd aria-hidden className="hidden shrink-0 items-center rounded-md border border-ink/15 bg-ink/5 px-1.5 py-0.5 text-[10px] font-bold text-soft transition-opacity group-focus-within:opacity-0 lg:flex">
            ⌘K
          </kbd>
        )}
      </form>

      {showPanel && (
        <>
          <button
            type="button"
            aria-label="Close search suggestions"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div
            role="listbox"
            aria-label="Search suggestions"
            className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-[18px] border border-ink/10 bg-surface shadow-lift"
          >
            {loading ? (
              <ul className="divide-y divide-ink/5 p-2" aria-label="Loading suggestions">
                {[0, 1, 2].map((i) => (
                  <li key={i} className="flex animate-pulse items-center gap-3 px-2 py-2.5" aria-hidden>
                    <span className="h-10 w-10 shrink-0 rounded-full bg-ink/10" />
                    <span className="min-w-0 flex-1 space-y-1.5">
                      <span className="block h-3 w-3/4 rounded-full bg-ink/10" />
                      <span className="block h-2.5 w-1/2 rounded-full bg-ink/10" />
                    </span>
                  </li>
                ))}
              </ul>
            ) : results.length === 0 ? (
              <p className="px-4 py-4 text-sm font-semibold text-soft">
                No matches for “{query.trim()}” — press Enter to browse everything.
              </p>
            ) : (
              <>
                <ul className="max-h-[55vh] divide-y divide-ink/5 overflow-y-auto p-1.5">
                  {results.map((dish, i) => (
                    <li key={dish.id} role="option" aria-selected={i === activeIdx}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIdx(i)}
                        onClick={() => goToDish(dish)}
                        className={`flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2 text-left transition-colors ${i === activeIdx ? "bg-accent/10" : "hover:bg-accent/5"}`}
                      >
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full">
                          <Image src={dish.image} alt="" fill sizes="40px" className="object-cover" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold">{dish.name}</span>
                          <span className="block truncate text-xs font-medium text-soft">
                            {dish.restaurantName} · {formatINR(dish.price)}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={submit}
                  className="block w-full border-t border-ink/10 bg-accent/5 px-4 py-2.5 text-center text-xs font-extrabold text-accent transition-colors hover:bg-accent/10"
                >
                  See all results for “{query.trim()}”
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
