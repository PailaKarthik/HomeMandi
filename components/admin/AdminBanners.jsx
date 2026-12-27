"use client";

import { useState } from "react";
import { apiFetch, getToken } from "@/lib/client/api-client";
import PlateLoader from "@/components/ui/PlateLoader";
import { IconCheck } from "@/components/ui/icons";
import { AdminError, btnCls, dangerBtnCls, inputCls, submitBtnCls, useAdminList } from "./ui";

/**
 * Home banners — simple by design: pick an image (uploaded to Postgres
 * media storage via /api/admin/media) and a title. Everything else
 * (position, link) is handled by the server/defaults.
 */
export default function AdminBanners() {
  const { items: banners, error, setError, busyId, act, upsertItem, removeItem } = useAdminList("/api/admin/banners", "banners");
  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState(""); // /api/media/<id> after upload
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState(null); // { id, title, imageUrl }
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  if (banners === null) {
    return <div className="flex min-h-[40vh] items-center justify-center"><PlateLoader className="h-24 w-24" /></div>;
  }

  // Upload the image file straight to Postgres media storage; the
  // returned /api/media/<id> URL is what gets saved on the banner.
  const uploadImage = async (file, apply) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Please choose an image file.");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const token = getToken();
      const res = await fetch("/api/admin/media", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed. Please try again.");
      apply(data.media.url);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const create = (e) => {
    e.preventDefault();
    if (!imageUrl) return setError("Upload an image first.");
    act(
      "banner-new",
      () => apiFetch("/api/admin/banners", { method: "POST", body: { title: title.trim(), imageUrl } }),
      (res) => { upsertItem(res.banner); setTitle(""); setImageUrl(""); }
    );
  };

  const saveEdit = () =>
    act(
      `bedit-${editing.id}`,
      () => apiFetch(`/api/admin/banners/${editing.id}`, { method: "PATCH", body: { title: editing.title.trim(), imageUrl: editing.imageUrl } }),
      (res) => { upsertItem(res.banner); setEditing(null); }
    );

  const remove = (b) => {
    setConfirmDeleteId(null);
    act(`bdel-${b.id}`, () => apiFetch(`/api/admin/banners/${b.id}`, { method: "DELETE" }), (res) => removeItem(res.removed?.id || b.id));
  };

  const uploadBox = (value, apply, label) => (
    <label className="block cursor-pointer overflow-hidden rounded-[16px] border border-dashed border-ink/25 bg-surface transition-colors hover:border-accent">
      {value ? (
        <span className="relative block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Banner preview" className="h-32 w-full object-cover sm:h-36" />
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold text-onaccent">
            <IconCheck width={12} height={12} /> Image uploaded — tap to change
          </span>
        </span>
      ) : (
        <span className="flex flex-col items-center gap-1.5 px-4 py-8 text-center">
          <span className="text-sm font-extrabold text-ink">{uploading ? "Uploading…" : label}</span>
          <span className="text-xs font-semibold text-soft">JPG, PNG, WebP or GIF · stored in Postgres</span>
        </span>
      )}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={uploading}
        onChange={(e) => { uploadImage(e.target.files?.[0], apply); e.target.value = ""; }}
        aria-label={label}
      />
    </label>
  );

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">Home banners</h2>
      <AdminError error={error} />

      <form onSubmit={create} className="mt-5 rounded-[18px] border border-ink/10 bg-card p-4 sm:p-5">
        {uploadBox(imageUrl, setImageUrl, "Upload banner image")}
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <input
            required
            className={`${inputCls} flex-1`}
            placeholder="Banner title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Banner title"
          />
          <button type="submit" disabled={busyId === "banner-new" || uploading || !imageUrl} className={submitBtnCls}>
            Add banner
          </button>
        </div>
      </form>

      <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
        {banners.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No banners yet — upload an image above to add one.</p>}
        {banners.map((b, i) => (
          <div key={b.id} className={i > 0 ? "border-t border-ink/10" : ""}>
            <div className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.imageUrl} alt={b.title} className="h-11 w-20 shrink-0 rounded-lg border border-ink/10 object-cover" />
              <p className="min-w-0 flex-1 truncate text-sm font-bold">{b.title}</p>
              <span className={`text-xs font-bold ${b.isActive ? "text-green-600" : "text-red-500"}`}>{b.isActive ? "Live" : "Hidden"}</span>
              <button type="button" disabled={busyId === `b-${b.id}`} onClick={() => act(`b-${b.id}`, () => apiFetch(`/api/admin/banners/${b.id}`, { method: "PATCH", body: { isActive: !b.isActive } }), (res) => upsertItem(res.banner))} className={btnCls}>
                {b.isActive ? "Hide" : "Show"}
              </button>
              <button type="button" onClick={() => setEditing(editing?.id === b.id ? null : { id: b.id, title: b.title, imageUrl: b.imageUrl })} className={btnCls}>Edit</button>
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
                className="border-t border-ink/10 bg-surface/60 px-5 py-4"
              >
                {uploadBox(editing.imageUrl, (v) => setEditing((cur) => ({ ...cur, imageUrl: v })), "Upload replacement image")}
                <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    required
                    className={`${inputCls} flex-1`}
                    placeholder="Banner title"
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    aria-label="Banner title"
                  />
                  <button type="submit" disabled={busyId === `bedit-${b.id}` || uploading} className={submitBtnCls}>Save</button>
                  <button type="button" onClick={() => setEditing(null)} className={btnCls}>Cancel</button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
