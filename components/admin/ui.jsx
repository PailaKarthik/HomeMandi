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
 * Shared admin list fetching: loads `data[key]` from an admin API route
 * and provides act(key, fn) which runs a mutation then reloads the list.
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

  const act = async (k, fn) => {
    setBusyId(k);
    try {
      await fn();
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return { items, error, busyId, act, reload, setItems };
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
