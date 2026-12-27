"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR } from "@/lib/domain/format";
import PlateLoader from "@/components/ui/PlateLoader";
import AccessDenied from "@/components/ui/AccessDenied";
import { ROLES } from "@/lib/domain/roles";

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-3.5 py-2.5 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";
const btnCls =
  "rounded-full border border-ink/20 px-3.5 py-1.5 text-xs font-bold transition-colors hover:border-accent hover:text-accent disabled:opacity-50";
const primaryBtnCls =
  "rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50";
const dangerBtnCls =
  "rounded-full border border-red-500/40 px-3.5 py-1.5 text-xs font-bold text-red-600 transition-colors hover:bg-red-500 hover:text-white disabled:opacity-50 dark:text-red-400";


function Stat({ label, value }) {
  return (
    <div className="rounded-[18px] border border-ink/10 bg-card p-4 sm:p-5">
      <p className="truncate font-display text-2xl font-semibold italic text-accent sm:text-3xl">{value}</p>
      <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{label}</p>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function AdminDashboard() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [users, setUsers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [userQuery, setUserQuery] = useState("");
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);
  const [couponForm, setCouponForm] = useState({ code: "", title: "", discountType: "percent", discountValue: "", minOrder: "0", maxDiscount: "" });

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login?next=/dashboard/admin");
    // wrong role: AccessDenied renders below (no silent bounce)
  }, [ready, user, router]);

  const load = useCallback(async () => {
    try {
      const [s, r, u, c, o] = await Promise.all([
        apiFetch("/api/admin/stats"),
        apiFetch("/api/admin/restaurants"),
        apiFetch("/api/admin/users"),
        apiFetch("/api/admin/coupons"),
        apiFetch("/api/admin/orders"),
      ]);
      setStats(s);
      setRestaurants(r.restaurants || []);
      setUsers(u.users || []);
      setCoupons(c.coupons || []);
      setOrders(o.orders || []);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") load();
  }, [user, load]);

  const act = async (key, fn) => {
    setBusyId(key);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const setRestaurantStatus = (id, status) =>
    act(`r-${id}`, () => apiFetch(`/api/admin/restaurants/${id}`, { method: "PATCH", body: { status } }));

  const toggleUser = (u) =>
    act(`u-${u.id}`, () => apiFetch(`/api/admin/users/${u.id}`, { method: "PATCH", body: { isActive: !u.isActive } }));

  const changeUserRole = (u, role) =>
    act(`role-${u.id}`, () => apiFetch(`/api/admin/users/${u.id}`, { method: "PATCH", body: { role } }));

  const removeUser = (u) => {
    setConfirmRemoveId(null);
    act(`del-${u.id}`, () => apiFetch(`/api/admin/users/${u.id}`, { method: "DELETE" }));
  };

  const toggleCoupon = (c) =>
    act(`c-${c.id}`, () => apiFetch(`/api/admin/coupons/${c.id}`, { method: "PATCH", body: { isActive: !c.isActive } }));

  const createCoupon = async (e) => {
    e.preventDefault();
    setBusyId("coupon-new");
    try {
      await apiFetch("/api/admin/coupons", {
        method: "POST",
        body: {
          code: couponForm.code.trim().toUpperCase(),
          title: couponForm.title.trim(),
          discountType: couponForm.discountType,
          discountValue: Number(couponForm.discountValue),
          minOrder: Number(couponForm.minOrder || 0),
          maxDiscount: couponForm.maxDiscount ? Number(couponForm.maxDiscount) : null,
        },
      });
      setCouponForm({ code: "", title: "", discountType: "percent", discountValue: "", minOrder: "0", maxDiscount: "" });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (!ready || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-28">
        <PlateLoader className="h-28 w-28" />
      </div>
    );
  }
  if (user.role !== "admin") return <AccessDenied requiredRole="admin" />;

  const totalUsers = stats ? Object.values(stats.usersByRole || {}).reduce((a, b) => a + b, 0) : 0;
  const totalOrders = stats ? Object.values(stats.ordersByStatus || {}).reduce((a, b) => a + b, 0) : 0;
  const pending = restaurants.filter((r) => r.status === "pending").length;
  const visibleUsers = users.filter((u) =>
    `${u.name} ${u.email}`.toLowerCase().includes(userQuery.trim().toLowerCase())
  );

  return (
    <section className="shell pb-20 pt-24 sm:pt-32">
      <div className="mx-auto max-w-6xl">
        <p className="eyebrow"><span aria-hidden className="h-px w-8 bg-accent" /> Admin dashboard</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Platform <em className="font-display font-medium italic text-accent">control room</em>
        </h1>

        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          <Stat label="Users" value={stats ? totalUsers : "—"} />
          <Stat label="Restaurants" value={stats ? `${stats.restaurantsByStatus?.approved || 0} approved` : "—"} />
          <Stat label="Pending review" value={stats ? pending : "—"} />
          <Stat label="Orders" value={stats ? totalOrders : "—"} />
          <Stat label="Revenue (today)" value={stats ? formatINR(stats.revenue?.today) : "—"} />
        </div>

        <Section title="Restaurant approvals">
          <div className="overflow-hidden rounded-[18px] border border-ink/10 bg-card">
            {restaurants.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No restaurants yet.</p>}
            {restaurants.map((r, i) => (
              <div key={r.id} className={`flex flex-wrap items-center gap-3 px-5 py-4 ${i > 0 ? "border-t border-ink/10" : ""}`}>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{r.name}</p>
                  <p className="truncate text-xs font-semibold text-soft">
                    {r.city} · owner {r.ownerEmail}
                  </p>
                </div>
                <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{r.status}</span>
                <div className="flex gap-1.5">
                  {r.status !== "approved" && (
                    <button type="button" disabled={busyId === `r-${r.id}`} onClick={() => setRestaurantStatus(r.id, "approved")} className={primaryBtnCls}>Approve</button>
                  )}
                  {r.status === "approved" && (
                    <button type="button" disabled={busyId === `r-${r.id}`} onClick={() => setRestaurantStatus(r.id, "suspended")} className={btnCls}>Suspend</button>
                  )}
                  {r.status !== "rejected" && (
                    <button type="button" disabled={busyId === `r-${r.id}`} onClick={() => setRestaurantStatus(r.id, "rejected")} className={btnCls}>Reject</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Users">
          <input
            className={inputCls}
            placeholder="Search by name or email…"
            value={userQuery}
            onChange={(e) => setUserQuery(e.target.value)}
            aria-label="Search users"
          />
          <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
            {visibleUsers.map((u, i) => (
                <div key={u.id} className={`flex flex-wrap items-center gap-3 px-5 py-3.5 ${i > 0 ? "border-t border-ink/10" : ""}`}>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                      <span className="truncate">{u.name}</span>
                      {u.id === user.id && (
                        <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-accent">You</span>
                      )}
                    </p>
                    <p className="truncate text-xs font-semibold text-soft">{u.email}</p>
                  </div>
                  <span className={`text-xs font-bold ${u.isActive ? "text-green-600" : "text-red-500"}`}>{u.isActive ? "Active" : "Blocked"}</span>
                  <label className="sr-only" htmlFor={`role-${u.id}`}>Role for {u.name}</label>
                  <select
                    id={`role-${u.id}`}
                    value={u.role}
                    disabled={busyId === `role-${u.id}` || u.id === user.id}
                    onChange={(e) => changeUserRole(u, e.target.value)}
                    className="rounded-full border border-ink/20 bg-surface px-3 py-1.5 text-xs font-bold capitalize outline-none transition-colors focus:border-accent disabled:opacity-50"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                  {u.id !== user.id && (
                    <>
                      <button type="button" disabled={busyId === `u-${u.id}`} onClick={() => toggleUser(u)} className={btnCls}>
                        {u.isActive ? "Block" : "Unblock"}
                      </button>
                      {confirmRemoveId === u.id ? (
                        <span className="flex items-center gap-1.5">
                          <button type="button" disabled={busyId === `del-${u.id}`} onClick={() => removeUser(u)} className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-500 disabled:opacity-50">
                            Confirm remove
                          </button>
                          <button type="button" onClick={() => setConfirmRemoveId(null)} className={btnCls}>Keep</button>
                        </span>
                      ) : (
                        <button type="button" onClick={() => setConfirmRemoveId(u.id)} className={dangerBtnCls}>
                          Remove
                        </button>
                      )}
                    </>
                  )}
                </div>
              ))}
            {visibleUsers.length === 0 && (
              <p className="p-5 text-sm font-semibold text-soft">No users match your search.</p>
            )}
          </div>
          <p className="mt-2 text-xs font-medium text-soft">
            Changing a role takes effect on the user&apos;s next login. Users with orders or a restaurant can&apos;t be permanently removed — block them instead.
          </p>
        </Section>

        <Section title="Coupons">
          <form onSubmit={createCoupon} className="grid gap-2.5 rounded-[18px] border border-ink/10 bg-card p-4 sm:grid-cols-[130px_1fr_130px_110px_110px_110px_auto] sm:p-5">
            <input required className={inputCls} placeholder="CODE" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} aria-label="Coupon code" />
            <input className={inputCls} placeholder="Title" value={couponForm.title} onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })} aria-label="Coupon title" />
            <select className={inputCls} value={couponForm.discountType} onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })} aria-label="Discount type">
              <option value="percent">% off</option>
              <option value="flat">₹ off</option>
            </select>
            <input required type="number" min="1" className={inputCls} placeholder="Value" value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })} aria-label="Discount value" />
            <input type="number" min="0" className={inputCls} placeholder="Min ₹" value={couponForm.minOrder} onChange={(e) => setCouponForm({ ...couponForm, minOrder: e.target.value })} aria-label="Minimum order" />
            <input type="number" min="1" className={inputCls} placeholder="Max ₹" value={couponForm.maxDiscount} onChange={(e) => setCouponForm({ ...couponForm, maxDiscount: e.target.value })} aria-label="Max discount" />
            <button type="submit" disabled={busyId === "coupon-new"} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50">
              Add
            </button>
          </form>
          <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
            {coupons.map((c, i) => (
              <div key={c.id} className={`flex flex-wrap items-center gap-3 px-5 py-3.5 ${i > 0 ? "border-t border-ink/10" : ""}`}>
                <span className="font-bold tracking-wide">{c.code}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-soft">
                  {c.discountType === "percent" ? `${c.discountValue}% off` : `${formatINR(c.discountValue)} off`}
                  {c.minOrder > 0 ? ` · min ${formatINR(c.minOrder)}` : ""} · used {c.usedCount}
                </span>
                <span className={`text-xs font-bold ${c.isActive ? "text-green-600" : "text-red-500"}`}>{c.isActive ? "Active" : "Off"}</span>
                <button type="button" disabled={busyId === `c-${c.id}`} onClick={() => toggleCoupon(c)} className={btnCls}>
                  {c.isActive ? "Deactivate" : "Activate"}
                </button>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Recent orders">
          <div className="overflow-hidden rounded-[18px] border border-ink/10 bg-card">
            {orders.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No orders yet.</p>}
            {orders.slice(0, 15).map((o, i) => (
              <div key={o.id} className={`flex flex-wrap items-center gap-3 px-5 py-3.5 ${i > 0 ? "border-t border-ink/10" : ""}`}>
                <span className="font-display font-semibold">{o.publicId}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-soft">
                  {o.restaurantName} · {o.customerName || "Customer"}
                </span>
                <span className="text-sm font-bold">{formatINR(o.total)}</span>
                <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{o.status}</span>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </section>
  );
}
