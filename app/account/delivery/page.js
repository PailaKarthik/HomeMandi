"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { useRoleGuard, GuardLoader } from "@/components/ui/RoleGuard";
import AccessDenied from "@/components/ui/AccessDenied";
import { hasRole } from "@/lib/domain/roles";
import { apiFetch } from "@/lib/client/api-client";
import BackButton from "@/components/ui/BackButton";
import PlateLoader from "@/components/ui/PlateLoader";
import { IconArrow, IconBike, IconCheck } from "@/components/ui/icons";

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-3.5 py-2.5 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";

/**
 * Register for delivery — a customer's delivery partner application.
 * The admin team reviews it in the admin panel (Delivery requests);
 * on approval the account role becomes "delivery".
 */
export default function DeliveryRegisterPage() {
  const { user } = useAuth();
  const guard = useRoleGuard(["customer", "delivery"], { nextPath: "/account/delivery" });
  const [application, setApplication] = useState(undefined); // undefined = loading
  const [form, setForm] = useState({
    name: "", email: "", phone: "", city: "", vehicle: "bike", note: "",
    address: "", pincode: "", areas: "", licenceNumber: "", vehicleNumber: "",
    availability: "", emergencyName: "", emergencyPhone: "", experience: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch("/api/delivery/apply");
      setApplication(data.application || null);
      if (data.application) {
        const a = data.application;
        setForm({
          name: a.name || "", email: a.email || "", phone: a.phone || "", city: a.city || "",
          vehicle: a.vehicle || "bike", note: a.note || "",
          address: a.address || "", pincode: a.pincode || "", areas: a.areas || "",
          licenceNumber: a.licenceNumber || "", vehicleNumber: a.vehicleNumber || "",
          availability: a.availability || "", emergencyName: a.emergencyName || "",
          emergencyPhone: a.emergencyPhone || "", experience: a.experience || "",
        });
      }
    } catch {
      setApplication(null);
    }
  }, []);

  useEffect(() => {
    if (guard === "ok") load();
  }, [guard, load]);

  // Prefill contact basics from the signed-in account when starting fresh.
  useEffect(() => {
    if (!user || application !== null) return;
    setForm((f) => ({
      ...f,
      name: f.name || user.name || "",
      email: f.email || user.email || "",
      phone: f.phone || user.phone || "",
    }));
  }, [user, application]);

  const submit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setError("Please enter your full name.");
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError("Please enter a valid email address.");
    if (form.phone.replace(/\D/g, "").length < 10) return setError("Please enter a phone number with at least 10 digits.");
    if (form.city.trim().length < 2) return setError("Please enter your city.");
    if (form.address.trim().length < 5) return setError("Please enter your full address.");
    if (form.pincode.trim() && !/^\d{6}$/.test(form.pincode.trim())) return setError("Pincode must be 6 digits.");
    if (form.emergencyPhone.trim() && form.emergencyPhone.replace(/\D/g, "").length < 10) return setError("Emergency contact phone needs at least 10 digits.");
    setBusy(true); setError("");
    try {
      const data = await apiFetch("/api/delivery/apply", { method: "POST", body: { ...form, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), city: form.city.trim(), note: form.note.trim(), address: form.address.trim(), pincode: form.pincode.trim() } });
      setApplication(data.application);
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (guard === "loading" || application === undefined) return <GuardLoader />;
  if (guard === "denied") return <AccessDenied requiredRole="customer" />;

  const isDelivery = hasRole(user, "delivery");
  const status = application?.status;

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto max-w-xl">
        <div className="flex items-center gap-3">
          <BackButton fallback="/account" />
          <h1 className="text-3xl font-extrabold tracking-tight">Register for delivery</h1>
        </div>

        <div className="mt-6 rounded-[20px] border border-ink/10 bg-card p-5 sm:p-6">
          <p className="flex items-center gap-2 text-sm font-semibold leading-relaxed text-soft">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/10 text-accent"><IconBike width={18} height={18} /></span>
            Apply to deliver Home Mandi orders. Our admin team reviews every request; if yours is approved, your account gets the delivery role and you can use the delivery dashboard.
          </p>

          {isDelivery || status === "approved" ? (
            <div className="mt-5">
              <p className="flex items-center gap-2 rounded-xl bg-accent/10 px-4 py-3 text-sm font-bold text-accent">
                <IconCheck width={16} height={16} /> You are a delivery partner on Home Mandi.
              </p>
              <Link href="/" className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent">
                Open delivery dashboard <IconArrow width={15} height={15} />
              </Link>
            </div>
          ) : (
            <>
              {status === "pending" && !sent && (
                <p className="mt-5 rounded-xl bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-700 dark:text-amber-300">
                  Your application is waiting for our review. You can update the details below while you wait.
                </p>
              )}
              {status === "rejected" && !sent && (
                <p className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
                  Your last application was not approved. You can apply again with correct details.
                </p>
              )}
              {sent && (
                <p className="mt-5 flex items-center gap-2 rounded-xl bg-accent/10 px-4 py-3 text-sm font-bold text-accent">
                  <IconCheck width={16} height={16} /> Application sent. We will review it soon.
                </p>
              )}
              {error && (
                <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>
              )}

              <form onSubmit={submit} className="mt-5 space-y-3.5" noValidate>
                <div>
                  <label htmlFor="delivery-name" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Full name</label>
                  <input id="delivery-name" className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Ravi Kumar" autoComplete="name" />
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="delivery-phone" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Phone</label>
                    <input id="delivery-phone" className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="98765 43210" autoComplete="tel" />
                  </div>
                  <div>
                    <label htmlFor="delivery-city" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">City you will deliver in</label>
                    <input id="delivery-city" className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g. Hyderabad" />
                  </div>
                </div>
                <div>
                  <label htmlFor="delivery-vehicle" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Your vehicle</label>
                  <select id="delivery-vehicle" className={inputCls} value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })}>
                    <option value="bike">Bike</option>
                    <option value="scooter">Scooter</option>
                    <option value="bicycle">Bicycle</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="delivery-email" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Email</label>
                  <input id="delivery-email" type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" autoComplete="email" />
                </div>
                <div>
                  <label htmlFor="delivery-address" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Full address</label>
                  <input id="delivery-address" className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="House no, street, landmark" autoComplete="street-address" />
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="delivery-pincode" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Pincode</label>
                    <input id="delivery-pincode" className={inputCls} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} placeholder="e.g. 500034" inputMode="numeric" maxLength={6} autoComplete="postal-code" />
                  </div>
                  <div>
                    <label htmlFor="delivery-areas" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Areas you will deliver in</label>
                    <input id="delivery-areas" className={inputCls} value={form.areas} onChange={(e) => setForm({ ...form, areas: e.target.value })} placeholder="e.g. Banjara Hills, Jubilee Hills" />
                  </div>
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="delivery-licence" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Driving licence number</label>
                    <input id="delivery-licence" className={inputCls} value={form.licenceNumber} onChange={(e) => setForm({ ...form, licenceNumber: e.target.value })} placeholder="Licence number" />
                  </div>
                  <div>
                    <label htmlFor="delivery-vehicle-no" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Vehicle number</label>
                    <input id="delivery-vehicle-no" className={inputCls} value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} placeholder="e.g. TS09 AB 1234" />
                  </div>
                </div>
                <div>
                  <label htmlFor="delivery-availability" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">When are you available?</label>
                  <input id="delivery-availability" className={inputCls} value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} placeholder="e.g. Weekdays 9 AM – 9 PM, weekends full day" />
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="delivery-emergency-name" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Emergency contact name</label>
                    <input id="delivery-emergency-name" className={inputCls} value={form.emergencyName} onChange={(e) => setForm({ ...form, emergencyName: e.target.value })} placeholder="Family member name" />
                  </div>
                  <div>
                    <label htmlFor="delivery-emergency-phone" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Emergency contact phone</label>
                    <input id="delivery-emergency-phone" type="tel" className={inputCls} value={form.emergencyPhone} onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })} placeholder="98765 43210" autoComplete="tel" />
                  </div>
                </div>
                <div>
                  <label htmlFor="delivery-experience" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Delivery experience (optional)</label>
                  <input id="delivery-experience" className={inputCls} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="e.g. 1 year delivering food in this city" />
                </div>
                <div>
                  <label htmlFor="delivery-note" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Anything we should know? (optional)</label>
                  <textarea id="delivery-note" rows={3} className={`${inputCls} resize-none`} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value.slice(0, 500) })} placeholder="Available hours, areas you cover…" />
                </div>
                <button type="submit" disabled={busy} className="w-full rounded-full bg-accent py-3.5 text-sm font-extrabold text-onaccent transition-colors hover:brightness-110 disabled:opacity-50">
                  {busy ? "Sending…" : status === "pending" ? "Update application" : "Apply for delivery"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
