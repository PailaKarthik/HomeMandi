"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/client/api-client";
import { inputCls, submitBtnCls } from "@/components/admin/ui";
import EarningsPanel from "@/components/dashboard/EarningsPanel";

export default function AdminCommission() {
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiFetch("/api/admin/commission")
      .then(({ settings }) => setForm(settings))
      .catch((err) => setMessage(err.message));
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const { settings } = await apiFetch("/api/admin/commission", {
        method: "PUT",
        body: { restaurantPct: Number(form.restaurantPct), riderEarning: Number(form.riderEarning) },
      });
      setForm(settings);
      setMessage("Saved. New orders will use these values; existing orders are unchanged.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  const field = (key, label, max) => (
    <label className="text-xs font-bold text-soft">
      {label}
      <input type="number" required min="0" max={max} step="1" className={`${inputCls} mt-1`} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );

  return (
    <div>
      <h1 className="text-xl font-extrabold tracking-tight">Commission &amp; earnings</h1>
      {form && (
        <form onSubmit={save} className="mt-3 grid gap-3 rounded-[18px] border border-ink/10 bg-card p-4 sm:grid-cols-3">
          {field("restaurantPct", "Restaurant share (%)", 100)}
          <p className="text-xs font-bold text-soft">
            Home Mandi share (%)
            <span className="mt-2 block text-lg text-ink">{100 - Number(form.restaurantPct)}</span>
          </p>
          {field("riderEarning", "Rider earning per delivered order (₹)", 10000)}
          <button type="submit" disabled={busy} className={`${submitBtnCls} sm:col-span-3 sm:justify-self-start`}>Save settings</button>
        </form>
      )}
      {message && <p role="status" className="mt-2 text-sm font-semibold text-soft">{message}</p>}
      <EarningsPanel admin />
    </div>
  );
}
