import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/client/api-client";

export const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-3.5 py-2.5 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";
export const btnCls =
  "rounded-full border border-ink/20 px-3.5 py-1.5 text-xs font-bold transition-colors hover:border-accent hover:text-accent disabled:opacity-50";
export const primaryBtnCls =
  "rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50";
export const dangerBtnCls =
  "rounded-full border border-red-500/40 px-3.5 py-1.5 text-xs font-bold text-red-600 transition-colors hover:bg-red-500 hover:text-white disabled:opacity-50 dark:text-red-400";
export const submitBtnCls =
  "rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50";

/**
 * Shared admin list fetching: loads `data[key]` from an admin API route.
 *
 * act(key, fn, applyResult) runs a mutation. When applyResult is given it
 * updates the list LOCALLY from the mutation response (the APIs return the
 * saved item) — no extra GET reload. Without it, act reloads the list
 * (fallback). Local helpers: upsertItem, mergeItem, removeItem.
 */
export function useAdminList(path, key) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const pathRef = useRef(path);
  pathRef.current = path;

  const reload = useCallback(async () => {
    try {
      const data = await apiFetch(pathRef.current);
      setItems(data[key] || []);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [key]);

  useEffect(() => { reload(); }, [reload]);

  const upsertItem = useCallback((item) => {
    if (!item?.id) return;
    setItems((prev) => {
      if (!prev) return prev;
      const exists = prev.some((x) => x.id === item.id);
      const next = exists ? prev.map((x) => (x.id === item.id ? { ...x, ...item } : x)) : [...prev, item];
      // Banners carry sortOrder — keep display order without a reload.
      if (next.every((x) => typeof x.sortOrder === "number")) {
        next.sort((a, b) => a.sortOrder - b.sortOrder);
      }
      return next;
    });
  }, []);

  const mergeItem = useCallback((id, patch) => {
    if (!patch) return;
    setItems((prev) => (prev ? prev.map((x) => (x.id === id ? { ...x, ...patch } : x)) : prev));
  }, []);

  const removeItem = useCallback((id) => {
    setItems((prev) => (prev ? prev.filter((x) => x.id !== id) : prev));
  }, []);

  const act = async (k, fn, applyResult) => {
    setBusyId(k);
    try {
      const result = await fn();
      if (applyResult) {
        applyResult(result);
        setError("");
      } else {
        await reload();
      }
      return result;
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return { items, error, busyId, act, reload, setItems, upsertItem, mergeItem, removeItem };
}

/**
 * Offset-paginated variant for big admin lists: fetches ONE page at a
 * time (`?page=&limit=` + filter params) instead of downloading every
 * row. `params` (e.g. { status: "pending" }) resets to page 1 whenever
 * it changes. Returns the same helpers as useAdminList plus
 * { pagination, page, goToPage, meta } — meta is the raw last response
 * (counts/totals for filter labels and headers).
 */
export function useAdminPaginatedList(path, key, { limit = 20, params = {} } = {}) {
  const [items, setItems] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const pathRef = useRef(path);
  pathRef.current = path;
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const pageRef = useRef(1);
  pageRef.current = page;

  const fetchPage = useCallback(async (pg, { reset = false } = {}) => {
    try {
      const qs = new URLSearchParams({ page: String(pg), limit: String(limit) });
      for (const [k, v] of Object.entries(paramsRef.current || {})) {
        if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
      }
      const data = await apiFetch(`${pathRef.current}?${qs.toString()}`);
      setItems(data[key] || []);
      setPagination(data.pagination || null);
      setMeta(data);
      setError("");
      if (reset) setPage(pg);
      return data;
    } catch (err) {
      setError(err.message);
      if (reset) setItems([]);
      return null;
    }
  }, [key, limit]);

  // Filter params changed (or first mount): back to page 1.
  const paramsKey = JSON.stringify(params);
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      fetchPage(1, { reset: true });
      return;
    }
    setItems(null);
    setPage(1);
    fetchPage(1, { reset: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey]);

  const goToPage = useCallback((pg) => {
    const target = Math.max(1, pg);
    setPage(target);
    return fetchPage(target);
  }, [fetchPage]);

  const reload = useCallback(async () => { await fetchPage(pageRef.current); }, [fetchPage]);

  const mergeItem = useCallback((id, patch) => {
    if (!patch) return;
    setItems((prev) => (prev ? prev.map((x) => (x.id === id ? { ...x, ...patch } : x)) : prev));
  }, []);

  const removeItem = useCallback((id) => {
    setItems((prev) => (prev ? prev.filter((x) => x.id !== id) : prev));
  }, []);

  const upsertItem = useCallback((item) => {
    if (!item?.id) return;
    setItems((prev) => {
      if (!prev) return [item];
      return prev.some((x) => x.id === item.id)
        ? prev.map((x) => (x.id === item.id ? { ...x, ...item } : x))
        : [item, ...prev];
    });
  }, []);

  const act = async (k, fn, applyResult) => {
    setBusyId(k);
    try {
      const result = await fn();
      if (applyResult) {
        applyResult(result);
        setError("");
      } else {
        await reload();
      }
      return result;
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return { items, error, busyId, act, reload, setItems, upsertItem, mergeItem, removeItem, pagination, page, goToPage, meta };
}

/** Previous/Next pager with plain page info. Renders nothing for a single page. */
export function Pager({ pagination, onPage, busy }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={busy || !pagination.hasPrev}
        onClick={() => onPage(pagination.page - 1)}
        className={btnCls}
      >
        Previous
      </button>
      <button
        type="button"
        disabled={busy || !pagination.hasNext}
        onClick={() => onPage(pagination.page + 1)}
        className={btnCls}
      >
        Next
      </button>
      <span className="text-xs font-bold text-soft">
        Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
      </span>
    </div>
  );
}

export function AdminError({ error }) {
  if (!error) return null;
  return (
    <p role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
      {error}
    </p>
  );
}

export function Stat({ label, value, href }) {
  const inner = (
    <>
      <p className="truncate font-display text-2xl font-semibold italic text-accent sm:text-3xl">{value}</p>
      <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{label}</p>
    </>
  );
  const cls = "rounded-[18px] border border-ink/10 bg-card p-4 sm:p-5";
  return href ? (
    <a href={href} className={`${cls} transition-colors hover:border-accent/50`}>{inner}</a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function Breakdown({ title, items }) {
  return (
    <div className="rounded-[18px] border border-ink/10 bg-card p-4 sm:p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{title}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {items.map(({ label, value }) => (
          <span key={label} className="rounded-full bg-accent/10 px-3 py-1 text-xs font-bold text-accent">
            {label}: {value}
          </span>
        ))}
      </div>
    </div>
  );
}
