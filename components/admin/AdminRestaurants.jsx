"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/client/api-client";
import { uploadImageFile } from "@/lib/client/media-upload";
import PlateLoader from "@/components/ui/PlateLoader";
import { AdminError, btnCls, inputCls, primaryBtnCls, submitBtnCls, useAdminList } from "./ui";

const emptyForm = { name: "", city: "Hyderabad", area: "", cuisine: "", tagline: "", minOrder: "199", ownerEmail: "", status: "approved" };

export default function AdminRestaurants() {
  const { items: restaurants, error, busyId, act, upsertItem, mergeItem } = useAdminList("/api/admin/restaurants", "restaurants");
  const [form, setForm] = useState(emptyForm);
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  const pickImage = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      setImageUrl(await uploadImageFile(file));
    } catch {
      setImageUrl("");
    } finally {
      setUploading(false);
    }
  };

  if (restaurants === null) {
    return <div className="flex min-h-[40vh] items-center justify-center"><PlateLoader className="h-24 w-24" /></div>;
  }

  const setStatus = (id, status) =>
    act(`r-${id}`, () => apiFetch(`/api/admin/restaurants/${id}`, { method: "PATCH", body: { status } }), (res) => mergeItem(id, res.restaurant));

  const create = (e) => {
    e.preventDefault();
    act(
      "restaurant-new",
      () =>
        apiFetch("/api/admin/restaurants", {
          method: "POST",
          body: {
            name: form.name.trim(), city: form.city.trim(), area: form.area.trim(),
            cuisine: form.cuisine.trim(), tagline: form.tagline.trim(),
            minOrder: Number(form.minOrder || 0),
            ownerEmail: form.ownerEmail.trim() || undefined,
            status: form.status,
            image: imageUrl || undefined,
          },
        }),
      (res) => { upsertItem(res.restaurant); setForm(emptyForm); setImageUrl(""); }
    );
  };

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">Restaurants</h2>
      <AdminError error={error} />

      <form onSubmit={create} className="mt-5 grid gap-2.5 rounded-[18px] border border-ink/10 bg-card p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
        <label className="block cursor-pointer overflow-hidden rounded-xl border border-dashed border-ink/25 bg-surface transition-colors hover:border-accent sm:col-span-2 lg:col-span-4">
          {imageUrl ? (
            <span className="relative block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl} alt="Restaurant preview" className="h-28 w-full object-cover" />
              <span className="absolute right-2 top-2 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold text-onaccent">Photo uploaded — tap to change</span>
            </span>
          ) : (
            <span className="flex flex-col items-center gap-1 px-4 py-5 text-center">
              <span className="text-sm font-extrabold">{uploading ? "Uploading…" : "Upload restaurant photo"}</span>
              <span className="text-xs font-semibold text-soft">JPG, PNG, WebP, GIF or AVIF</span>
            </span>
          )}
          <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => { pickImage(e.target.files?.[0]); e.target.value = ""; }} aria-label="Upload restaurant photo" />
        </label>
        <input required className={inputCls} placeholder="Restaurant name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Restaurant name" />
        <input required className={inputCls} placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} aria-label="City" />
        <input className={inputCls} placeholder="Area (e.g. Banjara Hills)" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} aria-label="Area" />
        <input className={inputCls} placeholder="Cuisine (e.g. Yemeni Mandi)" value={form.cuisine} onChange={(e) => setForm({ ...form, cuisine: e.target.value })} aria-label="Cuisine" />
        <input className={inputCls} placeholder="Tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} aria-label="Tagline" />
        <input type="number" min="0" className={inputCls} placeholder="Minimum order ₹" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} aria-label="Minimum order" />
        <input type="email" className={inputCls} placeholder="Owner email (optional)" value={form.ownerEmail} onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })} aria-label="Owner email" />
        <div className="flex gap-2">
          <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} aria-label="Initial status">
            <option value="approved">Live (approved)</option>
            <option value="pending">Pending review</option>
          </select>
          <button type="submit" disabled={busyId === "restaurant-new"} className={submitBtnCls}>Add</button>
        </div>
      </form>

      <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
        {restaurants.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No restaurants yet — add one above or approve a partner application.</p>}
        {restaurants.map((r, i) => (
          <div key={r.id} className={`flex flex-wrap items-center gap-3 px-5 py-4 ${i > 0 ? "border-t border-ink/10" : ""}`}>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{r.name}</p>
              <p className="truncate text-xs font-semibold text-soft">
                {r.city} · {r.ownerEmail ? `owner ${r.ownerEmail}` : "no owner linked"}
              </p>
            </div>
            <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{r.status}</span>
            <div className="flex gap-1.5">
              {r.status !== "approved" && (
                <button type="button" disabled={busyId === `r-${r.id}`} onClick={() => setStatus(r.id, "approved")} className={primaryBtnCls}>Approve</button>
              )}
              {r.status === "approved" && (
                <button type="button" disabled={busyId === `r-${r.id}`} onClick={() => setStatus(r.id, "suspended")} className={btnCls}>Suspend</button>
              )}
              {r.status !== "rejected" && (
                <button type="button" disabled={busyId === `r-${r.id}`} onClick={() => setStatus(r.id, "rejected")} className={btnCls}>Reject</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
