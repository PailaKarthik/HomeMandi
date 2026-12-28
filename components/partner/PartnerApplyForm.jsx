"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import { uploadImageFile } from "@/lib/client/media-upload";
import PlateLoader from "@/components/ui/PlateLoader";
import { IconCheck } from "@/components/ui/icons";

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-4 py-3 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";
const labelCls = "mb-1.5 block text-[10px] font-bold uppercase tracking-[0.18em] text-soft";

const empty = {
  restaurantName: "", ownerName: "", email: "", phone: "", city: "", area: "", cuisine: "", message: "",
  address: "", pincode: "", alternatePhone: "", openingTime: "", closingTime: "", deliveryTime: "",
  minOrder: "199", experience: "", fssaiNumber: "", gstNumber: "", website: "", instagram: "", image: "",
};

export default function PartnerApplyForm() {
  const { user, ready } = useAuth();
  const [application, setApplication] = useState(undefined); // undefined = loading
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm((f) => ({ ...f, ownerName: f.ownerName || user.name || "", email: f.email || user.email || "", phone: f.phone || user.phone || "" }));
    let cancelled = false;
    (async () => {
      try {
        const data = await apiFetch("/api/partner/apply");
        if (cancelled) return;
        setApplication(data.application || null);
        // Rejected last time: prefill everything so they only fix and resend.
        if (data.application?.status === "rejected") {
          const a = data.application;
          setForm({
            restaurantName: a.restaurantName || "", ownerName: a.ownerName || "", email: a.email || "",
            phone: a.phone || "", city: a.city || "", area: a.area || "", cuisine: a.cuisine || "",
            message: a.message || "", address: a.address || "", pincode: a.pincode || "",
            alternatePhone: a.alternatePhone || "", openingTime: a.openingTime || "",
            closingTime: a.closingTime || "", deliveryTime: a.deliveryTime || "",
            minOrder: String(a.minOrder ?? 199), experience: a.experience || "",
            fssaiNumber: a.fssaiNumber || "", gstNumber: a.gstNumber || "",
            website: a.website || "", instagram: a.instagram || "", image: a.image || "",
          });
        }
      } catch {
        if (!cancelled) setApplication(null);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  const pickPhoto = async (file) => {
    if (!file) return;
    setUploading(true); setError("");
    try {
      const url = await uploadImageFile(file);
      setForm((f) => ({ ...f, image: url }));
    } catch (err) {
      setError(err.message || "Photo upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.restaurantName.trim().length < 2) return setError("Please enter your restaurant name.");
    if (form.ownerName.trim().length < 2) return setError("Please enter the owner name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError("Please enter a valid email address.");
    if (form.phone.replace(/\D/g, "").length < 10) return setError("Please enter a phone number with at least 10 digits.");
    if (form.alternatePhone.trim() && form.alternatePhone.replace(/\D/g, "").length < 10) return setError("Alternate phone also needs at least 10 digits.");
    if (form.city.trim().length < 2) return setError("Please enter your city.");
    if (form.address.trim().length < 5) return setError("Please enter the full address of your restaurant.");
    if (form.pincode.trim() && !/^\d{6}$/.test(form.pincode.trim())) return setError("Pincode must be 6 digits.");
    setError("");
    setBusy(true);
    try {
      const data = await apiFetch("/api/partner/apply", { method: "POST", body: { ...form, minOrder: Number(form.minOrder || 199) } });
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
          <Link href="/" className="rounded-full bg-ink px-6 py-3 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent">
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
          <label htmlFor="pa-addr" className={labelCls}>Full address</label>
          <input id="pa-addr" className={inputCls} value={form.address} onChange={set("address")} placeholder="Shop no, street, landmark" autoComplete="street-address" />
        </div>
        <div>
          <label htmlFor="pa-pin" className={labelCls}>Pincode</label>
          <input id="pa-pin" className={inputCls} value={form.pincode} onChange={set("pincode")} placeholder="e.g. 500034" inputMode="numeric" maxLength={6} autoComplete="postal-code" />
        </div>
        <div>
          <label htmlFor="pa-altphone" className={labelCls}>Alternate phone (optional)</label>
          <input id="pa-altphone" type="tel" className={inputCls} value={form.alternatePhone} onChange={set("alternatePhone")} placeholder="Second contact number" autoComplete="tel" />
        </div>
        <div>
          <label htmlFor="pa-open" className={labelCls}>Opening time</label>
          <input id="pa-open" className={inputCls} value={form.openingTime} onChange={set("openingTime")} placeholder="e.g. 11:00 AM" />
        </div>
        <div>
          <label htmlFor="pa-close" className={labelCls}>Closing time</label>
          <input id="pa-close" className={inputCls} value={form.closingTime} onChange={set("closingTime")} placeholder="e.g. 11:00 PM" />
        </div>
        <div>
          <label htmlFor="pa-deltime" className={labelCls}>Delivery time shown to customers</label>
          <input id="pa-deltime" className={inputCls} value={form.deliveryTime} onChange={set("deliveryTime")} placeholder="e.g. 30–40 min" />
        </div>
        <div>
          <label htmlFor="pa-minorder" className={labelCls}>Minimum order (₹)</label>
          <input id="pa-minorder" type="number" min="0" className={inputCls} value={form.minOrder} onChange={set("minOrder")} placeholder="199" />
        </div>
        <div>
          <label htmlFor="pa-exp" className={labelCls}>Experience (optional)</label>
          <input id="pa-exp" className={inputCls} value={form.experience} onChange={set("experience")} placeholder="e.g. Running this kitchen for 3 years" />
        </div>
        <div>
          <label htmlFor="pa-fssai" className={labelCls}>FSSAI number (optional)</label>
          <input id="pa-fssai" className={inputCls} value={form.fssaiNumber} onChange={set("fssaiNumber")} placeholder="Food licence number" />
        </div>
        <div>
          <label htmlFor="pa-gst" className={labelCls}>GST number (optional)</label>
          <input id="pa-gst" className={inputCls} value={form.gstNumber} onChange={set("gstNumber")} placeholder="GSTIN if you have one" />
        </div>
        <div>
          <label htmlFor="pa-web" className={labelCls}>Website (optional)</label>
          <input id="pa-web" className={inputCls} value={form.website} onChange={set("website")} placeholder="Your website link" />
        </div>
        <div>
          <label htmlFor="pa-insta" className={labelCls}>Instagram (optional)</label>
          <input id="pa-insta" className={inputCls} value={form.instagram} onChange={set("instagram")} placeholder="@yourkitchen" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="pa-photo" className={labelCls}>Restaurant photo (optional)</label>
          <label className="block cursor-pointer overflow-hidden rounded-xl border border-dashed border-ink/25 bg-surface transition-colors hover:border-accent">
            {form.image ? (
              <span className="relative block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={form.image} alt="Restaurant" className="h-36 w-full object-cover" />
                <span className="absolute right-2 top-2 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold text-onaccent">Photo uploaded — tap to change</span>
              </span>
            ) : (
              <span className="flex flex-col items-center gap-1 px-4 py-6 text-center">
                <span className="text-sm font-extrabold">{uploading ? "Uploading…" : "Upload restaurant photo"}</span>
                <span className="text-xs font-semibold text-soft">JPG, PNG, WebP, GIF or AVIF</span>
              </span>
            )}
            <input id="pa-photo" type="file" accept="image/*" className="sr-only" disabled={uploading}
              onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ""; }} aria-label="Upload restaurant photo" />
          </label>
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
