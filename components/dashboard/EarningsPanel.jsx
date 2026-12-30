"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR, formatDateTime } from "@/lib/domain/format";

const LABEL = { restaurant: "Restaurant", platform: "Home Mandi", rider: "Rider" };
const card = "rounded-[18px] border border-ink/10 bg-card p-4";

export default function EarningsPanel({ admin = false }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (offset = 0) => {
    setBusy(true);
    try {
      const next = await apiFetch(`/api/earnings?offset=${offset}`);
      setData((prev) => ({
        totals: next.totals,
        entries: offset ? [...prev.entries, ...next.entries] : next.entries,
      }));
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const markPaid = async (entry) => {
    if (!window.confirm(`Mark ${formatINR(entry.amount)} for ${entry.orderNumber} as paid? This records it only; no money is sent.`)) return;
    try {
      await apiFetch("/api/admin/commission", { method: "POST", body: { ids: [entry.id] } });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const errorLine = error && (
    <p className="mt-3 text-sm font-semibold text-red-600">
      {error} <button type="button" className="underline" onClick={() => load()}>Retry</button>
    </p>
  );
  if (!data) return errorLine || <p className="mt-3 text-sm font-semibold text-soft">Loading earnings…</p>;

  const sum = (match, field = "amount") => data.totals.filter(match).reduce((n, t) => n + t[field], 0);
  const payout = (t) => t.accountType !== "platform";
  const stats = admin
    ? [
        ["Restaurant payable", formatINR(sum((t) => t.accountType === "restaurant" && t.status === "payable"))],
        ["Home Mandi commission", formatINR(sum((t) => t.accountType === "platform"))],
        ["Rider payable", formatINR(sum((t) => t.accountType === "rider" && t.status === "payable"))],
        ["Pending settlement", formatINR(sum((t) => payout(t) && t.status === "payable"))],
        ["Paid", formatINR(sum((t) => payout(t) && t.status === "paid"))],
      ]
    : [
        ["Total earnings", formatINR(sum(() => true))],
        ["Pending settlement", formatINR(sum((t) => t.status === "payable"))],
        ["Already paid", formatINR(sum((t) => t.status === "paid"))],
        ["Delivered orders", sum(() => true, "count")],
      ];
  const hasMore = data.entries.length < sum(() => true, "count");

  return (
    <div className="mt-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {stats.map(([label, value]) => (
          <div key={label} className={card}>
            <p className="text-xs font-bold text-soft">{label}</p>
            <p className="mt-1 text-xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>
      {errorLine}
      <div className="mt-3 space-y-2">
        {data.entries.length === 0 && <p className="text-sm font-semibold text-soft">No earnings yet. They appear after an order is delivered.</p>}
        {data.entries.map((e) => (
          <div key={e.id} className={`${card} flex items-center justify-between gap-3`}>
            <div>
              <p className="text-sm font-extrabold">{e.orderNumber}{admin && ` · ${LABEL[e.accountType]}`}</p>
              <p className="text-xs font-semibold text-soft">Delivered {formatDateTime(e.deliveredAt)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-extrabold">{formatINR(e.amount)}</p>
              {e.accountType !== "platform" && (
                <p className="text-xs font-semibold text-soft">{e.status === "paid" ? "Paid" : "Pending"}</p>
              )}
              {admin && e.accountType !== "platform" && e.status === "payable" && (
                <button type="button" className="text-xs font-bold text-accent underline" onClick={() => markPaid(e)}>Mark paid</button>
              )}
            </div>
          </div>
        ))}
      </div>
      {hasMore && (
        <button type="button" disabled={busy} onClick={() => load(data.entries.length)} className="mt-3 text-sm font-bold text-accent underline disabled:opacity-50">
          Load more
        </button>
      )}
    </div>
  );
}
