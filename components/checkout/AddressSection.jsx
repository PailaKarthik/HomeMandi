"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/client/api-client";
import { IconCheck, IconPin, IconPlus } from "@/components/ui/icons";

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-4 py-3 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";
const labelCls = "mb-1.5 block text-[10px] font-bold uppercase tracking-[0.18em] text-soft";
const LABELS = ["Home", "Work", "Other"];

const emptyForm = (user) => ({
  label: "Home",
  name: user?.name || "",
  phone: user?.phone || "",
  addressLine: "",
  landmark: "",
  city: "",
  pincode: "",
});

/**
 * Saved-address picker used at checkout (and on the account page):
 * - saved addresses render as selectable cards (default preselected)
 * - the address form is shown ONLY when no address is chosen yet
 *   (first time, after deleting the last one, or via Add/Edit)
 * - addresses can be added, edited and deleted; changes save to the
 *   account via /api/addresses
 */
export default function AddressSection({ user, cityOptions = [], selectedId, onSelect }) {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [internalId, setInternalId] = useState(null);
  const currentId = selectedId !== undefined ? selectedId : internalId;

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => emptyForm(user));
  const [makeDefault, setMakeDefault] = useState(true);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const select = (addr) => {
    if (onSelect) onSelect(addr);
    else setInternalId(addr?.id || null);
  };
  const chosen = addresses.find((a) => a.id === currentId) || null;

  const pickAndNotify = (list) => {
    const next = list.find((a) => a.isDefault) || list[0] || null;
    select(next);
    return next;
  };

  const load = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await apiFetch("/api/addresses");
      const list = data.addresses || [];
      setAddresses(list);
      // Keep an existing valid selection; otherwise preselect default/first,
      // or open the form when there is nothing saved yet.
      const keep = list.find((a) => a.id === currentId);
      if (!keep) pickAndNotify(list);
      if (list.length === 0) {
        setEditingId(null);
        setForm(emptyForm(user));
        setFormOpen(true);
      }
    } catch (err) {
      setLoadError(err.message || "Could not load your saved addresses.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* load on mount only */ }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm(user));
    setMakeDefault(addresses.length === 0);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (addr) => {
    setEditingId(addr.id);
    setForm({
      label: addr.label || "Home",
      name: addr.name || "",
      phone: addr.phone || "",
      addressLine: addr.addressLine || "",
      landmark: addr.landmark || "",
      city: addr.city || "",
      pincode: addr.pincode || "",
    });
    setMakeDefault(!!addr.isDefault);
    setFormError("");
    setFormOpen(true);
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async () => {
    if (form.name.trim().length < 2) return setFormError("Please enter the full name.");
    if (form.phone.replace(/\D/g, "").length < 10) return setFormError("Please enter a phone number with at least 10 digits.");
    if (form.addressLine.trim().length < 8) return setFormError("Please enter a fuller address.");
    if (form.city.trim().length < 2) return setFormError("Please enter your city.");
    setFormError("");
    setSaving(true);
    try {
      const body = { ...form, name: form.name.trim(), phone: form.phone.trim(), addressLine: form.addressLine.trim(), city: form.city.trim(), isDefault: makeDefault };
      const data = editingId
        ? await apiFetch(`/api/addresses/${editingId}`, { method: "PATCH", body })
        : await apiFetch("/api/addresses", { method: "POST", body });
      const saved = data.address;
      // Refetch for canonical ordering (default first).
      const fresh = await apiFetch("/api/addresses");
      setAddresses(fresh.addresses || []);
      select(saved);
      setFormOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(err.message || "Could not save this address. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (addr) => {
    try {
      const data = await apiFetch(`/api/addresses/${addr.id}`, { method: "DELETE" });
      const list = data.addresses || [];
      setAddresses(list);
      setConfirmDeleteId(null);
      if (currentId === addr.id) pickAndNotify(list);
      if (list.length === 0) {
        setEditingId(null);
        setForm(emptyForm(user));
        setFormOpen(true);
      }
    } catch (err) {
      setFormError(err.message || "Could not delete this address.");
    }
  };

  if (loading) return <p className="text-sm font-semibold text-soft">Loading your addresses…</p>;

  if (loadError) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm font-semibold text-red-600 dark:text-red-400">{loadError}</p>
        <button type="button" onClick={load} className="rounded-full border border-ink/20 px-4 py-1.5 text-xs font-bold transition-colors hover:border-accent hover:text-accent">
          Try again
        </button>
      </div>
    );
  }

  const formEl = (
    <div>
      <h3 className="text-base font-extrabold tracking-tight">{editingId ? "Edit address" : "Add a new address"}</h3>

      <div className="mt-4 flex gap-2" role="radiogroup" aria-label="Address type">
        {LABELS.map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={form.label === l}
            onClick={() => setForm((f) => ({ ...f, label: l }))}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              form.label === l ? "bg-accent text-onaccent" : "border border-ink/20 text-soft hover:border-accent hover:text-ink"
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="addr-name" className={labelCls}>Full name</label>
          <input id="addr-name" className={inputCls} value={form.name} onChange={set("name")} placeholder="Your name" autoComplete="name" />
        </div>
        <div>
          <label htmlFor="addr-phone" className={labelCls}>Phone</label>
          <input id="addr-phone" type="tel" className={inputCls} value={form.phone} onChange={set("phone")} placeholder="98765 43210" autoComplete="tel" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="addr-line" className={labelCls}>Address</label>
          <textarea id="addr-line" rows={3} className={`${inputCls} resize-none`} value={form.addressLine} onChange={set("addressLine")} placeholder="Flat / house no, street, area…" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="addr-landmark" className={labelCls}>Landmark (optional)</label>
          <input id="addr-landmark" className={inputCls} value={form.landmark} onChange={set("landmark")} placeholder="Near…" />
        </div>
        <div>
          <label htmlFor="addr-city" className={labelCls}>City</label>
          <input id="addr-city" className={inputCls} value={form.city} onChange={set("city")} placeholder="Your city" list="hm-address-cities" autoComplete="address-level2" />
          <datalist id="hm-address-cities">
            {cityOptions.map((c) => <option key={c} value={c} />)}
          </datalist>
        </div>
        <div>
          <label htmlFor="addr-pin" className={labelCls}>Pincode (optional)</label>
          <input id="addr-pin" className={inputCls} value={form.pincode} onChange={set("pincode")} placeholder="e.g. 500032" inputMode="numeric" autoComplete="postal-code" />
        </div>
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-soft">
        <input type="checkbox" checked={makeDefault} onChange={(e) => setMakeDefault(e.target.checked)} className="h-4 w-4 accent-amber-600" />
        Make this my default address
      </label>

      {formError && (
        <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">{formError}</p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="rounded-full bg-ink px-6 py-3 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-60"
        >
          {saving ? "Saving…" : editingId ? "Save changes" : "Save address"}
        </button>
        {addresses.length > 0 && (
          <button
            type="button"
            onClick={() => { setFormOpen(false); setEditingId(null); setFormError(""); }}
            className="rounded-full border border-ink/20 px-5 py-3 text-sm font-bold text-soft transition-colors hover:border-accent hover:text-ink"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );

  if (formOpen) return formEl;

  return (
    <div>
      {chosen ? (
        <ul className="space-y-3" aria-label="Saved addresses">
          {addresses.map((addr) => {
            const selected = addr.id === currentId;
            return (
              <li
                key={addr.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  selected ? "border-accent/60 bg-accent/5 ring-1 ring-accent/40" : "border-ink/10 hover:border-ink/30"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="delivery-address"
                    aria-label={`Deliver to ${addr.label} address`}
                    checked={selected}
                    onChange={() => select(addr)}
                    className="mt-1 h-4 w-4 shrink-0 accent-amber-600"
                  />
                  <button type="button" onClick={() => select(addr)} className="min-w-0 flex-1 text-left">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">Default</span>
                      )}
                      {selected && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-accent">
                          <IconCheck width={12} height={12} /> Deliver here
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-sm font-bold">{addr.name} <span className="font-semibold text-soft">· {addr.phone}</span></span>
                    <span className="pretty mt-0.5 block text-[13px] leading-relaxed text-soft">
                      {addr.addressLine}
                      {addr.landmark ? `, ${addr.landmark}` : ""}
                      {addr.pincode ? ` — ${addr.pincode}` : ""}, {addr.city}
                    </span>
                  </button>
                  <IconPin width={17} height={17} className={`mt-0.5 shrink-0 ${selected ? "text-accent" : "text-soft"}`} />
                </div>

                <div className="mt-3 flex items-center gap-4 pl-7 text-xs font-bold">
                  <button type="button" onClick={() => openEdit(addr)} className="text-accent hover:underline">Edit</button>
                  {confirmDeleteId === addr.id ? (
                    <span className="inline-flex items-center gap-3 text-soft">
                      Delete this address?
                      <button type="button" onClick={() => remove(addr)} className="text-red-600 hover:underline dark:text-red-400">Yes, delete</button>
                      <button type="button" onClick={() => setConfirmDeleteId(null)} className="hover:text-ink hover:underline">Cancel</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteId(addr.id)} className="text-soft transition-colors hover:text-red-600 dark:hover:text-red-400">Delete</button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm font-semibold text-soft">No saved address chosen yet.</p>
      )}

      <button
        type="button"
        onClick={openAdd}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/25 px-4 py-3.5 text-sm font-bold text-accent transition-colors hover:border-accent hover:bg-accent/5"
      >
        <IconPlus width={16} height={16} /> Add a new address
      </button>
    </div>
  );
}
