"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR, formatDateTime } from "@/lib/domain/format";
import PlateLoader from "@/components/ui/PlateLoader";
import { AdminError, btnCls, dangerBtnCls, inputCls, submitBtnCls, useAdminList } from "./ui";

const emptyForm = { code: "", title: "", discountType: "percent", discountValue: "", minOrder: "0", maxDiscount: "", expiresAt: "", usageLimit: "" };

export default function AdminCoupons() {
  const { items: coupons, error, busyId, act, upsertItem, removeItem } = useAdminList("/api/admin/coupons", "coupons");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  if (coupons === null) {
    return <div className="flex min-h-[40vh] items-center justify-center"><PlateLoader className="h-24 w-24" /></div>;
  }

  const payload = (f) => ({
    title: f.title.trim(),
    discountType: f.discountType,
    discountValue: Number(f.discountValue),
    minOrder: Number(f.minOrder || 0),
    maxDiscount: f.maxDiscount ? Number(f.maxDiscount) : null,
    expiresAt: f.expiresAt ? new Date(f.expiresAt).toISOString() : null,
    usageLimit: f.usageLimit ? Number(f.usageLimit) : null,
  });

  const create = (e) => {
    e.preventDefault();
    act(
      "coupon-new",
      () => apiFetch("/api/admin/coupons", { method: "POST", body: { code: form.code.trim().toUpperCase(), ...payload(form) } }),
      (res) => { upsertItem(res.coupon); setForm(emptyForm); }
    );
  };

  const startEdit = (c) => {
    setEditingId(editingId === c.id ? null : c.id);
    setEditForm({
      title: c.title || "", discountType: c.discountType, discountValue: String(c.discountValue),
      minOrder: String(c.minOrder ?? 0), maxDiscount: c.maxDiscount ? String(c.maxDiscount) : "",
      expiresAt: c.expiresAt ? String(c.expiresAt).slice(0, 10) : "", usageLimit: c.usageLimit ? String(c.usageLimit) : "",
    });
  };

  const saveEdit = (c) =>
    act(
      `cedit-${c.id}`,
      () => apiFetch(`/api/admin/coupons/${c.id}`, { method: "PATCH", body: payload(editForm) }),
      (res) => { upsertItem(res.coupon); setEditForm(null); setEditingId(null); }
    );

  const remove = (c) => {
    setConfirmDeleteId(null);
    act(`cdel-${c.id}`, () => apiFetch(`/api/admin/coupons/${c.id}`, { method: "DELETE" }), (res) => removeItem(res.removed?.id || c.id));
  };

  const fields = (f, setF, prefix) => (
    <>
      <input className={inputCls} placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} aria-label={`${prefix} title`} />
      <select className={inputCls} value={f.discountType} onChange={(e) => setF({ ...f, discountType: e.target.value })} aria-label={`${prefix} discount type`}>
        <option value="percent">% off</option>
        <option value="flat">₹ off</option>
      </select>
      <input required type="number" min="1" className={inputCls} placeholder="Value" value={f.discountValue} onChange={(e) => setF({ ...f, discountValue: e.target.value })} aria-label={`${prefix} discount value`} />
      <input type="number" min="0" className={inputCls} placeholder="Min ₹" value={f.minOrder} onChange={(e) => setF({ ...f, minOrder: e.target.value })} aria-label={`${prefix} minimum order`} />
      <input type="number" min="1" className={inputCls} placeholder="Max ₹" value={f.maxDiscount} onChange={(e) => setF({ ...f, maxDiscount: e.target.value })} aria-label={`${prefix} max discount`} />
      <input type="date" className={inputCls} value={f.expiresAt} onChange={(e) => setF({ ...f, expiresAt: e.target.value })} aria-label={`${prefix} expiry date`} />
      <input type="number" min="1" className={inputCls} placeholder="Usage limit" value={f.usageLimit} onChange={(e) => setF({ ...f, usageLimit: e.target.value })} aria-label={`${prefix} usage limit`} />
    </>
  );

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">Coupons</h2>
      <AdminError error={error} />

      <form onSubmit={create} className="mt-5 grid gap-2.5 rounded-[18px] border border-ink/10 bg-card p-4 sm:grid-cols-[120px_repeat(7,1fr)_auto] sm:p-5">
        <input required className={inputCls} placeholder="CODE" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} aria-label="Coupon code" />
        {fields(form, setForm, "Coupon")}
        <button type="submit" disabled={busyId === "coupon-new"} className={submitBtnCls}>Add</button>
      </form>

      <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
        {coupons.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No coupons yet.</p>}
        {coupons.map((c, i) => (
          <div key={c.id} className={i > 0 ? "border-t border-ink/10" : ""}>
            <div className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              <span className="font-bold tracking-wide">{c.code}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-soft">
                {c.title ? `${c.title} · ` : ""}
                {c.discountType === "percent" ? `${c.discountValue}% off` : `${formatINR(c.discountValue)} off`}
                {c.minOrder > 0 ? ` · min ${formatINR(c.minOrder)}` : ""}
                {c.maxDiscount ? ` · up to ${formatINR(c.maxDiscount)}` : ""}
                {" "}· used {c.usedCount}{c.usageLimit ? `/${c.usageLimit}` : ""}
                {c.expiresAt ? ` · expires ${formatDateTime(c.expiresAt)}` : ""}
              </span>
              <span className={`text-xs font-bold ${c.isActive ? "text-green-600" : "text-red-500"}`}>{c.isActive ? "Active" : "Off"}</span>
              <button type="button" disabled={busyId === `c-${c.id}`} onClick={() => act(`c-${c.id}`, () => apiFetch(`/api/admin/coupons/${c.id}`, { method: "PATCH", body: { isActive: !c.isActive } }), (res) => upsertItem(res.coupon))} className={btnCls}>
                {c.isActive ? "Deactivate" : "Activate"}
              </button>
              <button type="button" onClick={() => startEdit(c)} className={btnCls}>Edit</button>
              {confirmDeleteId === c.id ? (
                <span className="flex items-center gap-1.5">
                  <button type="button" disabled={busyId === `cdel-${c.id}`} onClick={() => remove(c)} className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-500 disabled:opacity-50">
                    Confirm delete
                  </button>
                  <button type="button" onClick={() => setConfirmDeleteId(null)} className={btnCls}>Keep</button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmDeleteId(c.id)} className={dangerBtnCls}>Delete</button>
              )}
            </div>
            {editingId === c.id && editForm && (
              <form
                onSubmit={(e) => { e.preventDefault(); saveEdit(c); }}
                className="grid gap-2.5 border-t border-ink/10 bg-surface/60 px-5 py-4 sm:grid-cols-[1fr_repeat(6,1fr)_auto_auto]"
              >
                {fields(editForm, setEditForm, `Coupon ${c.code}`)}
                <button type="submit" disabled={busyId === `cedit-${c.id}`} className={submitBtnCls}>Save</button>
                <button type="button" onClick={() => { setEditingId(null); setEditForm(null); }} className={btnCls}>Cancel</button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
