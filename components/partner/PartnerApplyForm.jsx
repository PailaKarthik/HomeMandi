"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import PlateLoader from "@/components/ui/PlateLoader";
import { IconCheck } from "@/components/ui/icons";

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-4 py-3 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";
const labelCls = "mb-1.5 block text-[10px] font-bold uppercase tracking-[0.18em] text-soft";

const empty = { restaurantName: "", ownerName: "", email: "", phone: "", city: "", area: "", cuisine: "", message: "" };

export default function PartnerApplyForm() {
  const { user, ready } = useAuth();
  const [application, setApplication] = useState(undefined); // undefined = loading
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm((f) => ({ ...f, ownerName: f.ownerName || user.name || "", email: f.email || user.email || "", phone: f.phone || user.phone || "" }));
    let cancelled = false;
    (async () => {
      try {
        const data = await apiFetch("/api/partner/apply");
        if (!cancelled) setApplication(data.application || null);
      } catch {
        if (!cancelled) setApplication(null);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.restaurantName.trim().length < 2) return setError("Please enter your restaurant name.");
    if (form.ownerName.trim().length < 2) return setError("Please enter the owner name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError("Please enter a valid email address.");
    if (form.phone.replace(/\D/g, "").length < 10) return setError("Please enter a phone number with at least 10 digits.");
    if (form.city.trim().length < 2) return setError("Please enter your city.");
    setError("");
    setBusy(true);
    try {
      const data = await apiFetch("/api/partner/apply", { method: "POST", body: form });
      setApplication(data.application);
    } catch (err) {
      setError(err.message || "Could not submit your application. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!ready) {
    return (
      <div className="flex justify-center py-16">
        <PlateLoader className="h-24 w-24" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-[20px] border border-ink/10 bg-card p-6 text-center sm:p-8" id="apply">
        <h2 className="text-xl font-extrabold tracking-tight">Apply to become a partner</h2>
        <p className="mx-auto mt-2 max-w-md text-sm font-medium text-soft">
          Log in or create an account, then fill the short application form. Our team reviews every application.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/login?next=/partner" className="rounded-full bg-ink px-6 py-3 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent">
            Log in to apply
          </Link>
          <Link href="/register?next=/partner" className="rounded-full border border-ink/20 px-6 py-3 text-sm font-bold transition-colors hover:border-accent hover:text-accent">
            Create an account
          </Link>
        </div>
      </div>
    );
  }

  if (application === undefined) {
    return (
      <div className="flex justify-center py-16">
        <PlateLoader className="h-24 w-24" />
      </div>
    );
  }

  if (application?.status === "pending") {
    return (
      <div className="rounded-[20px] border border-accent/40 bg-accent/5 p-6 text-center sm:p-8" id="apply">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-accent/15 text-accent">
          <IconCheck width={26} height={26} />
        </span>
        <h2 className="mt-4 text-xl font-extrabold tracking-tight">Application submitted</h2>
        <p className="mx-auto mt-2 max-w-md text-sm font-medium text-soft">
          “{application.restaurantName}” is being reviewed by our team. We will approve it here once checked — you can track the status on this page.
        </p>
        <p className="mt-3 text-xs font-bold uppercase tracking-wide text-accent">Status: Pending review</p>
      </div>
    );
  }

  if (application?.status === "approved") {
    return (
      <div className="rounded-[20px] border border-green-600/40 bg-green-600/5 p-6 text-center sm:p-8" id="apply">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-600/15 text-green-600 dark:text-green-400">
          <IconCheck width={26} height={26} />
        </span>
        <h2 className="mt-4 text-xl font-extrabold tracking-tight">You are approved!</h2>
        <p className="mx-auto mt-2 max-w-md text-sm font-medium text-soft">
          “{application.restaurantName}” is live on Home Mandi. Add your menu and start taking orders from your dashboard.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard/restaurant" className="rounded-full bg-ink px-6 py-3 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent">
            Open restaurant dashboard
          </Link>
          {(application.restaurantSlug || application.restaurantId) && (
            <Link href={`/restaurants/${application.restaurantSlug || application.restaurantId}`} className="rounded-full border border-ink/20 px-6 py-3 text-sm font-bold transition-colors hover:border-accent hover:text-accent">
              View your restaurant page
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} id="apply" className="rounded-[20px] border border-ink/10 bg-card p-6 sm:p-8">
      <h2 className="text-xl font-extrabold tracking-tight">Apply to become a partner</h2>
      <p className="mt-1.5 text-sm font-medium text-soft">
        Fill this short form. Our team reviews it and approves your restaurant — then you can add your menu.
      </p>
      {application?.status === "rejected" && (
        <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
          Your last application was not approved. You can apply again below with correct details.
        </p>
      )}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pa-name" className={labelCls}>Restaurant name</label>
          <input id="pa-name" className={inputCls} value={form.restaurantName} onChange={set("restaurantName")} placeholder="e.g. Sultan's Mandi Court" />
        </div>
        <div>
          <label htmlFor="pa-owner" className={labelCls}>Owner name</label>
          <input id="pa-owner" className={inputCls} value={form.ownerName} onChange={set("ownerName")} placeholder="Your full name" autoComplete="name" />
        </div>
        <div>
          <label htmlFor="pa-email" className={labelCls}>Email</label>
          <input id="pa-email" type="email" className={inputCls} value={form.email} onChange={set("email")} placeholder="you@example.com" autoComplete="email" />
        </div>
        <div>
          <label htmlFor="pa-phone" className={labelCls}>Phone</label>
          <input id="pa-phone" type="tel" className={inputCls} value={form.phone} onChange={set("phone")} placeholder="98765 43210" autoComplete="tel" />
        </div>
        <div>
          <label htmlFor="pa-city" className={labelCls}>City</label>
          <input id="pa-city" className={inputCls} value={form.city} onChange={set("city")} placeholder="e.g. Hyderabad" autoComplete="address-level2" />
        </div>
        <div>
          <label htmlFor="pa-area" className={labelCls}>Area</label>
          <input id="pa-area" className={inputCls} value={form.area} onChange={set("area")} placeholder="e.g. Banjara Hills" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="pa-cuisine" className={labelCls}>Cuisine type</label>
          <input id="pa-cuisine" className={inputCls} value={form.cuisine} onChange={set("cuisine")} placeholder="e.g. Yemeni Mandi, Biryani, Kebabs" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="pa-msg" className={labelCls}>About your restaurant (optional)</label>
          <textarea id="pa-msg" rows={3} className={`${inputCls} resize-none`} value={form.message} onChange={set("message")} placeholder="Tell customers what makes your food special…" />
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="mt-5 w-full rounded-full bg-ink py-3.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-60 sm:w-auto sm:px-10"
      >
        {busy ? "Submitting…" : "Submit application"}
      </button>
    </form>
  );
}
