"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/client/api-client";
import PlateLoader from "@/components/ui/PlateLoader";
import { AdminError, btnCls, dangerBtnCls, inputCls, submitBtnCls, useAdminList } from "./ui";

const emptyForm = { title: "", subtitle: "", imageUrl: "", linkUrl: "", sortOrder: "0" };

export default function AdminBanners() {
  const { items: banners, error, setError, busyId, act, setItems } = useAdminList("/api/admin/banners", "banners");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  if (banners === null) {
    return <div className="flex min-h-[40vh] items-center justify-center"><PlateLoader className="h-24 w-24" /></div>;
  }

  const readFile = (file, apply) => {
    if (!file) return;
    if (file.size > 2_000_000) return setError("Banner image must be under 2MB.");
    const reader = new FileReader();
    reader.onload = () => apply(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const payload = (f) => ({
    title: f.title.trim(), subtitle: f.subtitle.trim(), imageUrl: f.imageUrl,
    linkUrl: f.linkUrl.trim(), sortOrder: Number(f.sortOrder || 0),
  });

  const create = (e) => {
    e.preventDefault();
    act("banner-new", async () => {
      await apiFetch("/api/admin/banners", { method: "POST", body: payload(form) });
      setForm(emptyForm);
    });
  };

  const saveEdit = () =>
    act(`bedit-${editing.id}`, async () => {
      await apiFetch(`/api/admin/banners/${editing.id}`, { method: "PATCH", body: payload(editing) });
      setEditing(null);
    });

  const remove = (b) => {
    setConfirmDeleteId(null);
    act(`bdel-${b.id}`, () => apiFetch(`/api/admin/banners/${b.id}`, { method: "DELETE" }));
  };

  const fileLabel = (f) =>
    f.imageUrl.startsWith("data:") ? "Image uploaded ✓ (change)" : "Upload image (max 2MB)";

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">Home banners</h2>
      <p className="mt-1 text-sm font-medium text-soft">These rotate at the top of the home page, lowest sort order first.</p>
      <AdminError error={error} />

      <form onSubmit={create} className="mt-5 grid gap-2.5 rounded-[18px] border border-ink/10 bg-card p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
        <input required className={inputCls} placeholder="Banner title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} aria-label="Banner title" />
        <input className={inputCls} placeholder="Subtitle (optional)" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} aria-label="Banner subtitle" />
        <input className={inputCls} placeholder="Link URL (e.g. /offers)" value={form.linkUrl} onChange={(e) => setForm({ ...form, linkUrl: e.target.value })} aria-label="Banner link URL" />
        <input type="number" min="0" className={inputCls} placeholder="Sort order" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} aria-label="Banner sort order" />
        <input className={inputCls} placeholder="Image URL (https://… or /images/…)" value={form.imageUrl.startsWith("data:") ? "" : form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} aria-label="Banner image URL" />
        <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-ink/25 px-3.5 py-2.5 text-xs font-bold text-soft transition-colors hover:border-accent hover:text-accent">
          {fileLabel(form)}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => readFile(e.target.files?.[0], (v) => setForm((f) => ({ ...f, imageUrl: v })))} aria-label="Upload banner image" />
        </label>
        <button type="submit" disabled={busyId === "banner-new"} className={submitBtnCls}>Add banner</button>
        {form.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={form.imageUrl} alt="Banner preview" className="h-20 w-full rounded-xl border border-ink/10 object-cover sm:col-span-2 lg:col-span-4" />
        )}
      </form>

      <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
        {banners.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No banners yet — the home carousel stays hidden until one is live.</p>}
        {banners.map((b, i) => (
          <div key={b.id} className={i > 0 ? "border-t border-ink/10" : ""}>
            <div className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.imageUrl} alt={b.title} className="h-11 w-20 shrink-0 rounded-lg border border-ink/10 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{b.title}</p>
                <p className="truncate text-xs font-semibold text-soft">
                  {b.subtitle || "—"} · order {b.sortOrder}{b.linkUrl ? ` · ${b.linkUrl}` : ""}
                </p>
              </div>
              <span className={`text-xs font-bold ${b.isActive ? "text-green-600" : "text-red-500"}`}>{b.isActive ? "Live" : "Hidden"}</span>
              <button type="button" disabled={busyId === `b-${b.id}`} onClick={() => act(`b-${b.id}`, () => apiFetch(`/api/admin/banners/${b.id}`, { method: "PATCH", body: { isActive: !b.isActive } }))} className={btnCls}>
                {b.isActive ? "Hide" : "Show"}
              </button>
              <button type="button" onClick={() => setEditing(editing?.id === b.id ? null : { ...b, sortOrder: String(b.sortOrder ?? 0) })} className={btnCls}>Edit</button>
              {confirmDeleteId === b.id ? (
                <span className="flex items-center gap-1.5">
                  <button type="button" disabled={busyId === `bdel-${b.id}`} onClick={() => remove(b)} className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-500 disabled:opacity-50">
                    Confirm delete
                  </button>
                  <button type="button" onClick={() => setConfirmDeleteId(null)} className={btnCls}>Keep</button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmDeleteId(b.id)} className={dangerBtnCls}>Delete</button>
              )}
            </div>
            {editing?.id === b.id && (
              <form
                onSubmit={(e) => { e.preventDefault(); saveEdit(); }}
                className="grid gap-2.5 border-t border-ink/10 bg-surface/60 px-5 py-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                <input required className={inputCls} placeholder="Banner title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} aria-label="Banner title" />
                <input className={inputCls} placeholder="Subtitle (optional)" value={editing.subtitle} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} aria-label="Banner subtitle" />
                <input className={inputCls} placeholder="Link URL" value={editing.linkUrl} onChange={(e) => setEditing({ ...editing, linkUrl: e.target.value })} aria-label="Banner link URL" />
                <input type="number" min="0" className={inputCls} placeholder="Sort order" value={editing.sortOrder} onChange={(e) => setEditing({ ...editing, sortOrder: e.target.value })} aria-label="Banner sort order" />
                <input className={inputCls} placeholder="Image URL" value={editing.imageUrl.startsWith("data:") ? "" : editing.imageUrl} onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })} aria-label="Banner image URL" />
                <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-ink/25 px-3.5 py-2.5 text-xs font-bold text-soft transition-colors hover:border-accent hover:text-accent">
                  Upload replacement image
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => readFile(e.target.files?.[0], (v) => setEditing((f) => ({ ...f, imageUrl: v })))} aria-label="Upload replacement banner image" />
                </label>
                <div className="flex gap-2">
                  <button type="submit" disabled={busyId === `bedit-${b.id}`} className={submitBtnCls}>Save</button>
                  <button type="button" onClick={() => setEditing(null)} className={btnCls}>Cancel</button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs font-medium text-soft">Kept in sync with the home page list ({banners.length} banner{banners.length === 1 ? "" : "s"}).</p>
      <span className="hidden">{typeof setItems === "function" ? "" : ""}</span>
    </div>
  );
}
