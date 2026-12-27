"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR, formatDateTime } from "@/lib/domain/format";
import { ROLE_LABEL, ROLES } from "@/lib/domain/roles";
import { STATUS_LABEL } from "@/lib/domain/order-status";
import PlateLoader from "@/components/ui/PlateLoader";
import AccessDenied from "@/components/ui/AccessDenied";

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-3.5 py-2.5 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";
const btnCls =
  "rounded-full border border-ink/20 px-3.5 py-1.5 text-xs font-bold transition-colors hover:border-accent hover:text-accent disabled:opacity-50";
const primaryBtnCls =
  "rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50";
const dangerBtnCls =
  "rounded-full border border-red-500/40 px-3.5 py-1.5 text-xs font-bold text-red-600 transition-colors hover:bg-red-500 hover:text-white disabled:opacity-50 dark:text-red-400";
const submitBtnCls =
  "rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50";

const ADMIN_CANCELLABLE = ["placed", "confirmed", "preparing", "ready"];
// Admins can move the kitchen pipeline forward (e.g. ownerless kitchens).
const ADMIN_NEXT = {
  placed: { status: "confirmed", label: "Confirm" },
  confirmed: { status: "preparing", label: "Start preparing" },
  preparing: { status: "ready", label: "Mark ready" },
};
const PAYMENT_LABEL = { upi: "UPI", card: "Card", cod: "Cash on delivery" };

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

function Breakdown({ title, items }) {
  return (
    <div className="rounded-[18px] border border-ink/10 bg-card p-4 sm:p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{title}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {items.map(({ label, value }) => (
          <span key={label} className="rounded-full bg-accent/10 px-3 py-1 text-xs font-bold text-accent">
            {label}: {value}
          </span>
        ))}
      </div>
    </div>
  );
}

const emptyCouponForm = { code: "", title: "", discountType: "percent", discountValue: "", minOrder: "0", maxDiscount: "", expiresAt: "", usageLimit: "" };
const emptyRestaurantForm = { name: "", city: "Hyderabad", area: "", cuisine: "", tagline: "", minOrder: "199", ownerEmail: "", status: "approved" };

export default function AdminDashboard() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [banners, setBanners] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [users, setUsers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [userQuery, setUserQuery] = useState("");
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);
  const [confirmDeleteCouponId, setConfirmDeleteCouponId] = useState(null);
  const [couponForm, setCouponForm] = useState(emptyCouponForm);
  const [bannerForm, setBannerForm] = useState({ title: "", subtitle: "", imageUrl: "", linkUrl: "", sortOrder: "0" });
  const [editingBanner, setEditingBanner] = useState(null);
  const [confirmDeleteBannerId, setConfirmDeleteBannerId] = useState(null);
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [couponEditForm, setCouponEditForm] = useState(null);
  const [restaurantForm, setRestaurantForm] = useState(emptyRestaurantForm);
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login?next=/dashboard/admin");
    // wrong role: AccessDenied renders below (no silent bounce)
  }, [ready, user, router]);

  const load = useCallback(async () => {
    try {
      const [s, r, u, c, o, b] = await Promise.all([
        apiFetch("/api/admin/stats"),
        apiFetch("/api/admin/restaurants"),
        apiFetch("/api/admin/users"),
        apiFetch("/api/admin/coupons"),
        apiFetch("/api/admin/orders"),
        apiFetch("/api/admin/banners"),
      ]);
      setStats(s);
      setBanners(b.banners || []);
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

  // ---- Restaurants ----
  const setRestaurantStatus = (id, status) =>
    act(`r-${id}`, () => apiFetch(`/api/admin/restaurants/${id}`, { method: "PATCH", body: { status } }));

  const createRestaurant = (e) => {
    e.preventDefault();
    act("restaurant-new", async () => {
      await apiFetch("/api/admin/restaurants", {
        method: "POST",
        body: {
          name: restaurantForm.name.trim(),
          city: restaurantForm.city.trim(),
          area: restaurantForm.area.trim(),
          cuisine: restaurantForm.cuisine.trim(),
          tagline: restaurantForm.tagline.trim(),
          minOrder: Number(restaurantForm.minOrder || 0),
          ownerEmail: restaurantForm.ownerEmail.trim() || undefined,
          status: restaurantForm.status,
        },
      });
      setRestaurantForm(emptyRestaurantForm);
    });
  };

  // ---- Users ----
  const toggleUser = (u) =>
    act(`u-${u.id}`, () => apiFetch(`/api/admin/users/${u.id}`, { method: "PATCH", body: { isActive: !u.isActive } }));

  const changeUserRole = (u, role) =>
    act(`role-${u.id}`, () => apiFetch(`/api/admin/users/${u.id}`, { method: "PATCH", body: { role } }));

  const removeUser = (u) => {
    setConfirmRemoveId(null);
    act(`del-${u.id}`, () => apiFetch(`/api/admin/users/${u.id}`, { method: "DELETE" }));
  };

  // ---- Coupons ----
  const toggleCoupon = (c) =>
    act(`c-${c.id}`, () => apiFetch(`/api/admin/coupons/${c.id}`, { method: "PATCH", body: { isActive: !c.isActive } }));

  const couponPayload = (f) => ({
    title: f.title.trim(),
    discountType: f.discountType,
    discountValue: Number(f.discountValue),
    minOrder: Number(f.minOrder || 0),
    maxDiscount: f.maxDiscount ? Number(f.maxDiscount) : null,
    expiresAt: f.expiresAt ? new Date(f.expiresAt).toISOString() : null,
    usageLimit: f.usageLimit ? Number(f.usageLimit) : null,
  });

  const createCoupon = (e) => {
    e.preventDefault();
    act("coupon-new", async () => {
      await apiFetch("/api/admin/coupons", {
        method: "POST",
        body: { code: couponForm.code.trim().toUpperCase(), ...couponPayload(couponForm) },
      });
      setCouponForm(emptyCouponForm);
    });
  };

  const startEditCoupon = (c) =>
    setCouponEditForm({
      title: c.title || "",
      discountType: c.discountType,
      discountValue: String(c.discountValue),
      minOrder: String(c.minOrder ?? 0),
      maxDiscount: c.maxDiscount ? String(c.maxDiscount) : "",
      expiresAt: c.expiresAt ? String(c.expiresAt).slice(0, 10) : "",
      usageLimit: c.usageLimit ? String(c.usageLimit) : "",
    });

  const saveCouponEdit = (c) =>
    act(`cedit-${c.id}`, async () => {
      await apiFetch(`/api/admin/coupons/${c.id}`, { method: "PATCH", body: couponPayload(couponEditForm) });
      setCouponEditForm(null);
      setEditingCouponId(null);
    });

  const deleteCoupon = (c) => {
    setConfirmDeleteCouponId(null);
    act(`cdel-${c.id}`, () => apiFetch(`/api/admin/coupons/${c.id}`, { method: "DELETE" }));
  };

  // ---- Orders ----
  const cancelOrder = (o) =>
    act(`ocancel-${o.id}`, () => apiFetch(`/api/orders/${o.id}/cancel`, { method: "POST" }));

  const advanceOrder = (o, status) =>
    act(`ofwd-${o.id}`, () => apiFetch(`/api/restaurant/orders/${o.id}`, { method: "PATCH", body: { status } }));

  // ---- Banners ----
  // Uploaded files are read as data URLs and stored on the banner row
  // (max ~2MB); admins can also paste an image URL instead.
  const readBannerFile = (file, apply) => {
    if (!file) return;
    if (file.size > 2_000_000) return setError("Banner image must be under 2MB.");
    const reader = new FileReader();
    reader.onload = () => apply(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const createBanner = (e) => {
    e.preventDefault();
    act("banner-new", async () => {
      await apiFetch("/api/admin/banners", {
        method: "POST",
        body: {
          title: bannerForm.title.trim(),
          subtitle: bannerForm.subtitle.trim(),
          imageUrl: bannerForm.imageUrl,
          linkUrl: bannerForm.linkUrl.trim(),
          sortOrder: Number(bannerForm.sortOrder || 0),
        },
      });
      setBannerForm({ title: "", subtitle: "", imageUrl: "", linkUrl: "", sortOrder: "0" });
    });
  };

  const saveBannerEdit = () =>
    act(`bedit-${editingBanner.id}`, async () => {
      await apiFetch(`/api/admin/banners/${editingBanner.id}`, {
        method: "PATCH",
        body: {
          title: editingBanner.title.trim(),
          subtitle: editingBanner.subtitle.trim(),
          imageUrl: editingBanner.imageUrl,
          linkUrl: editingBanner.linkUrl.trim(),
          sortOrder: Number(editingBanner.sortOrder || 0),
        },
      });
      setEditingBanner(null);
    });

  const toggleBanner = (b) =>
    act(`b-${b.id}`, () => apiFetch(`/api/admin/banners/${b.id}`, { method: "PATCH", body: { isActive: !b.isActive } }));

  const deleteBanner = (b) => {
    setConfirmDeleteBannerId(null);
    act(`bdel-${b.id}`, () => apiFetch(`/api/admin/banners/${b.id}`, { method: "DELETE" }));
  };

  if (!ready || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-28 w-28" />
      </div>
    );
  }
  if (user.role !== "admin") return <AccessDenied requiredRole="admin" />;

  const pending = restaurants.filter((r) => r.status === "pending").length;
  const visibleUsers = users.filter((u) =>
    `${u.name} ${u.email}`.toLowerCase().includes(userQuery.trim().toLowerCase())
  );
  const visibleOrders = orders.filter((o) => orderStatusFilter === "all" || o.status === orderStatusFilter);
  const rev = stats?.revenue || {};

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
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

        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          <Stat label="Total revenue" value={stats ? formatINR(rev.gross) : "—"} />
          <Stat label="Revenue today" value={stats ? formatINR(rev.today) : "—"} />
          <Stat label="Avg order value" value={stats ? formatINR(rev.avgOrderValue) : "—"} />
          <Stat label="Orders (all time)" value={stats ? rev.totalOrders ?? 0 : "—"} />
          <Stat label="Orders today" value={stats ? rev.ordersToday ?? 0 : "—"} />
          <Stat label="Pending review" value={stats ? pending : "—"} />
          <Stat label="Users" value={stats ? Object.values(stats.usersByRole || {}).reduce((a, b) => a + b, 0) : "—"} />
          <Stat label="Restaurants approved" value={stats ? stats.restaurantsByStatus?.approved || 0 : "—"} />
          <Stat label="Coupon redemptions" value={stats ? stats.coupons?.redemptions ?? 0 : "—"} />
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3 sm:gap-4">
          <Breakdown
            title="Users by role"
            items={ROLES.map((r) => ({ label: ROLE_LABEL[r], value: stats?.usersByRole?.[r] || 0 }))}
          />
          <Breakdown
            title="Restaurants by status"
            items={["approved", "pending", "suspended", "rejected"].map((s) => ({
              label: s[0].toUpperCase() + s.slice(1),
              value: stats?.restaurantsByStatus?.[s] || 0,
            }))}
          />
          <Breakdown
            title="Orders by status"
            items={Object.keys(STATUS_LABEL)
              .filter((s) => s !== "cancelled")
              .map((s) => ({ label: STATUS_LABEL[s], value: stats?.ordersByStatus?.[s] || 0 }))
              .concat([{ label: "Cancelled", value: stats?.ordersByStatus?.cancelled || 0 }])}
          />
        </div>

        <Section title="Top restaurants">
          <div className="overflow-hidden rounded-[18px] border border-ink/10 bg-card">
            {!stats?.topRestaurants?.length && <p className="p-5 text-sm font-semibold text-soft">No restaurants yet.</p>}
            {stats?.topRestaurants?.map((r, i) => (
              <div key={r.slug} className={`flex items-center gap-3 px-5 py-3.5 ${i > 0 ? "border-t border-ink/10" : ""}`}>
                <span className="font-display text-lg font-semibold italic text-accent">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{r.name}</span>
                <span className="text-xs font-semibold text-soft">{r.orders} order{r.orders === 1 ? "" : "s"}</span>
                <span className="text-sm font-bold">{formatINR(r.revenue)}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Home banners">
          <form onSubmit={createBanner} className="grid gap-2.5 rounded-[18px] border border-ink/10 bg-card p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
            <input required className={inputCls} placeholder="Banner title" value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} aria-label="Banner title" />
            <input className={inputCls} placeholder="Subtitle (optional)" value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} aria-label="Banner subtitle" />
            <input className={inputCls} placeholder="Link URL (e.g. /offers)" value={bannerForm.linkUrl} onChange={(e) => setBannerForm({ ...bannerForm, linkUrl: e.target.value })} aria-label="Banner link URL" />
            <input type="number" min="0" className={inputCls} placeholder="Sort order" value={bannerForm.sortOrder} onChange={(e) => setBannerForm({ ...bannerForm, sortOrder: e.target.value })} aria-label="Banner sort order" />
            <input className={inputCls} placeholder="Image URL (https://… or /images/…)" value={bannerForm.imageUrl.startsWith("data:") ? "" : bannerForm.imageUrl} onChange={(e) => setBannerForm({ ...bannerForm, imageUrl: e.target.value })} aria-label="Banner image URL" />
            <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-ink/25 px-3.5 py-2.5 text-xs font-bold text-soft transition-colors hover:border-accent hover:text-accent">
              {bannerForm.imageUrl.startsWith("data:") ? "Image uploaded ✓ (change)" : "Upload image (max 2MB)"}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => readBannerFile(e.target.files?.[0], (v) => setBannerForm((f) => ({ ...f, imageUrl: v })))} aria-label="Upload banner image" />
            </label>
            <button type="submit" disabled={busyId === "banner-new"} className={submitBtnCls}>
              Add banner
            </button>
            {bannerForm.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={bannerForm.imageUrl} alt="Banner preview" className="h-20 w-full rounded-xl border border-ink/10 object-cover sm:col-span-2 lg:col-span-4" />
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
                  <button type="button" disabled={busyId === `b-${b.id}`} onClick={() => toggleBanner(b)} className={btnCls}>
                    {b.isActive ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingBanner(editingBanner?.id === b.id ? null : { ...b, sortOrder: String(b.sortOrder ?? 0) })}
                    className={btnCls}
                  >
                    Edit
                  </button>
                  {confirmDeleteBannerId === b.id ? (
                    <span className="flex items-center gap-1.5">
                      <button type="button" disabled={busyId === `bdel-${b.id}`} onClick={() => deleteBanner(b)} className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-500 disabled:opacity-50">
                        Confirm delete
                      </button>
                      <button type="button" onClick={() => setConfirmDeleteBannerId(null)} className={btnCls}>Keep</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteBannerId(b.id)} className={dangerBtnCls}>
                      Delete
                    </button>
                  )}
                </div>
                {editingBanner?.id === b.id && (
                  <form
                    onSubmit={(e) => { e.preventDefault(); saveBannerEdit(); }}
                    className="grid gap-2.5 border-t border-ink/10 bg-surface/60 px-5 py-4 sm:grid-cols-2 lg:grid-cols-4"
                  >
                    <input required className={inputCls} placeholder="Banner title" value={editingBanner.title} onChange={(e) => setEditingBanner({ ...editingBanner, title: e.target.value })} aria-label="Banner title" />
                    <input className={inputCls} placeholder="Subtitle (optional)" value={editingBanner.subtitle} onChange={(e) => setEditingBanner({ ...editingBanner, subtitle: e.target.value })} aria-label="Banner subtitle" />
                    <input className={inputCls} placeholder="Link URL" value={editingBanner.linkUrl} onChange={(e) => setEditingBanner({ ...editingBanner, linkUrl: e.target.value })} aria-label="Banner link URL" />
                    <input type="number" min="0" className={inputCls} placeholder="Sort order" value={editingBanner.sortOrder} onChange={(e) => setEditingBanner({ ...editingBanner, sortOrder: e.target.value })} aria-label="Banner sort order" />
                    <input className={inputCls} placeholder="Image URL" value={editingBanner.imageUrl.startsWith("data:") ? "" : editingBanner.imageUrl} onChange={(e) => setEditingBanner({ ...editingBanner, imageUrl: e.target.value })} aria-label="Banner image URL" />
                    <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-ink/25 px-3.5 py-2.5 text-xs font-bold text-soft transition-colors hover:border-accent hover:text-accent">
                      Upload replacement image
                      <input type="file" accept="image/*" className="sr-only" onChange={(e) => readBannerFile(e.target.files?.[0], (v) => setEditingBanner((f) => ({ ...f, imageUrl: v })))} aria-label="Upload replacement banner image" />
                    </label>
                    <div className="flex gap-2">
                      <button type="submit" disabled={busyId === `bedit-${b.id}`} className={submitBtnCls}>Save</button>
                      <button type="button" onClick={() => setEditingBanner(null)} className={btnCls}>Cancel</button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs font-medium text-soft">Live banners appear at the top of the home page, lowest sort order first.</p>
        </Section>

        <Section title="Restaurants">
          <form onSubmit={createRestaurant} className="grid gap-2.5 rounded-[18px] border border-ink/10 bg-card p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
            <input required className={inputCls} placeholder="Restaurant name" value={restaurantForm.name} onChange={(e) => setRestaurantForm({ ...restaurantForm, name: e.target.value })} aria-label="Restaurant name" />
            <input required className={inputCls} placeholder="City" value={restaurantForm.city} onChange={(e) => setRestaurantForm({ ...restaurantForm, city: e.target.value })} aria-label="City" />
            <input className={inputCls} placeholder="Area (e.g. Banjara Hills)" value={restaurantForm.area} onChange={(e) => setRestaurantForm({ ...restaurantForm, area: e.target.value })} aria-label="Area" />
            <input className={inputCls} placeholder="Cuisine (e.g. Yemeni Mandi)" value={restaurantForm.cuisine} onChange={(e) => setRestaurantForm({ ...restaurantForm, cuisine: e.target.value })} aria-label="Cuisine" />
            <input className={inputCls} placeholder="Tagline" value={restaurantForm.tagline} onChange={(e) => setRestaurantForm({ ...restaurantForm, tagline: e.target.value })} aria-label="Tagline" />
            <input type="number" min="0" className={inputCls} placeholder="Minimum order ₹" value={restaurantForm.minOrder} onChange={(e) => setRestaurantForm({ ...restaurantForm, minOrder: e.target.value })} aria-label="Minimum order" />
            <input type="email" className={inputCls} placeholder="Owner email (optional)" value={restaurantForm.ownerEmail} onChange={(e) => setRestaurantForm({ ...restaurantForm, ownerEmail: e.target.value })} aria-label="Owner email" />
            <div className="flex gap-2">
              <select className={inputCls} value={restaurantForm.status} onChange={(e) => setRestaurantForm({ ...restaurantForm, status: e.target.value })} aria-label="Initial status">
                <option value="approved">Live (approved)</option>
                <option value="pending">Pending review</option>
              </select>
              <button type="submit" disabled={busyId === "restaurant-new"} className={submitBtnCls}>
                Add
              </button>
            </div>
          </form>

          <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
            {restaurants.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No restaurants yet — add one above or approve an application.</p>}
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
          <form onSubmit={createCoupon} className="grid gap-2.5 rounded-[18px] border border-ink/10 bg-card p-4 sm:grid-cols-[120px_1fr_120px_100px_100px_100px_150px_110px_auto] sm:p-5">
            <input required className={inputCls} placeholder="CODE" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} aria-label="Coupon code" />
            <input className={inputCls} placeholder="Title" value={couponForm.title} onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })} aria-label="Coupon title" />
            <select className={inputCls} value={couponForm.discountType} onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })} aria-label="Discount type">
              <option value="percent">% off</option>
              <option value="flat">₹ off</option>
            </select>
            <input required type="number" min="1" className={inputCls} placeholder="Value" value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })} aria-label="Discount value" />
            <input type="number" min="0" className={inputCls} placeholder="Min ₹" value={couponForm.minOrder} onChange={(e) => setCouponForm({ ...couponForm, minOrder: e.target.value })} aria-label="Minimum order" />
            <input type="number" min="1" className={inputCls} placeholder="Max ₹" value={couponForm.maxDiscount} onChange={(e) => setCouponForm({ ...couponForm, maxDiscount: e.target.value })} aria-label="Max discount" />
            <input type="date" className={inputCls} value={couponForm.expiresAt} onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })} aria-label="Expiry date" />
            <input type="number" min="1" className={inputCls} placeholder="Usage limit" value={couponForm.usageLimit} onChange={(e) => setCouponForm({ ...couponForm, usageLimit: e.target.value })} aria-label="Usage limit" />
            <button type="submit" disabled={busyId === "coupon-new"} className={submitBtnCls}>
              Add
            </button>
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
                  <button type="button" disabled={busyId === `c-${c.id}`} onClick={() => toggleCoupon(c)} className={btnCls}>
                    {c.isActive ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEditingCouponId(editingCouponId === c.id ? null : c.id); startEditCoupon(c); }}
                    className={btnCls}
                  >
                    Edit
                  </button>
                  {confirmDeleteCouponId === c.id ? (
                    <span className="flex items-center gap-1.5">
                      <button type="button" disabled={busyId === `cdel-${c.id}`} onClick={() => deleteCoupon(c)} className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-500 disabled:opacity-50">
                        Confirm delete
                      </button>
                      <button type="button" onClick={() => setConfirmDeleteCouponId(null)} className={btnCls}>Keep</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteCouponId(c.id)} className={dangerBtnCls}>
                      Delete
                    </button>
                  )}
                </div>
                {editingCouponId === c.id && couponEditForm && (
                  <form
                    onSubmit={(e) => { e.preventDefault(); saveCouponEdit(c); }}
                    className="grid gap-2.5 border-t border-ink/10 bg-surface/60 px-5 py-4 sm:grid-cols-[1fr_120px_100px_100px_100px_150px_110px_auto_auto]"
                  >
                    <input className={inputCls} placeholder="Title" value={couponEditForm.title} onChange={(e) => setCouponEditForm({ ...couponEditForm, title: e.target.value })} aria-label={`Title for ${c.code}`} />
                    <select className={inputCls} value={couponEditForm.discountType} onChange={(e) => setCouponEditForm({ ...couponEditForm, discountType: e.target.value })} aria-label="Discount type">
                      <option value="percent">% off</option>
                      <option value="flat">₹ off</option>
                    </select>
                    <input required type="number" min="1" className={inputCls} placeholder="Value" value={couponEditForm.discountValue} onChange={(e) => setCouponEditForm({ ...couponEditForm, discountValue: e.target.value })} aria-label="Discount value" />
                    <input type="number" min="0" className={inputCls} placeholder="Min ₹" value={couponEditForm.minOrder} onChange={(e) => setCouponEditForm({ ...couponEditForm, minOrder: e.target.value })} aria-label="Minimum order" />
                    <input type="number" min="1" className={inputCls} placeholder="Max ₹" value={couponEditForm.maxDiscount} onChange={(e) => setCouponEditForm({ ...couponEditForm, maxDiscount: e.target.value })} aria-label="Max discount" />
                    <input type="date" className={inputCls} value={couponEditForm.expiresAt} onChange={(e) => setCouponEditForm({ ...couponEditForm, expiresAt: e.target.value })} aria-label="Expiry date" />
                    <input type="number" min="1" className={inputCls} placeholder="Usage limit" value={couponEditForm.usageLimit} onChange={(e) => setCouponEditForm({ ...couponEditForm, usageLimit: e.target.value })} aria-label="Usage limit" />
                    <button type="submit" disabled={busyId === `cedit-${c.id}`} className={submitBtnCls}>Save</button>
                    <button type="button" onClick={() => { setEditingCouponId(null); setCouponEditForm(null); }} className={btnCls}>Cancel</button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </Section>

        <Section title="Orders">
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="order-status-filter">Filter orders by status</label>
            <select
              id="order-status-filter"
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="rounded-full border border-ink/20 bg-surface px-4 py-2 text-xs font-bold outline-none transition-colors focus:border-accent"
            >
              <option value="all">All statuses</option>
              {Object.entries(STATUS_LABEL).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <span className="text-xs font-semibold text-soft">{visibleOrders.length} shown</span>
          </div>
          <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
            {visibleOrders.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No orders match this filter.</p>}
            {visibleOrders.map((o, i) => (
              <div key={o.id} className={i > 0 ? "border-t border-ink/10" : ""}>
                <div className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => setExpandedOrderId(expandedOrderId === o.id ? null : o.id)}
                    aria-expanded={expandedOrderId === o.id}
                    className="font-display font-semibold hover:text-accent"
                  >
                    {o.publicId}
                  </button>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-soft">
                    {o.restaurantName} · {o.customerName || "Customer"} · {formatDateTime(o.createdAt)}
                  </span>
                  <span className="text-sm font-bold">{formatINR(o.total)}</span>
                  <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{STATUS_LABEL[o.status] || o.status}</span>
                  {ADMIN_NEXT[o.status] && (
                    <button type="button" disabled={busyId === `ofwd-${o.id}`} onClick={() => advanceOrder(o, ADMIN_NEXT[o.status].status)} className={primaryBtnCls}>
                      {ADMIN_NEXT[o.status].label}
                    </button>
                  )}
                  {ADMIN_CANCELLABLE.includes(o.status) && (
                    <button type="button" disabled={busyId === `ocancel-${o.id}`} onClick={() => cancelOrder(o)} className={dangerBtnCls}>
                      Cancel order
                    </button>
                  )}
                </div>
                {expandedOrderId === o.id && (
                  <div className="border-t border-ink/10 bg-surface/60 px-5 py-4 text-sm">
                    <p className="font-semibold text-soft">
                      {o.items.map((it) => `${it.qty} × ${it.name}`).join(", ") || "No items"}
                    </p>
                    <dl className="mt-3 grid max-w-md gap-1 text-soft">
                      <div className="flex justify-between"><dt>Customer</dt><dd className="font-bold text-ink">{o.customerName} · {o.customerPhone}</dd></div>
                      <div className="flex justify-between gap-4"><dt>Address</dt><dd className="text-right font-bold text-ink">{o.address}, {o.city}</dd></div>
                      <div className="flex justify-between"><dt>Payment</dt><dd className="font-bold text-ink">{PAYMENT_LABEL[o.paymentMethod] || o.paymentMethod} · {o.paymentStatus}</dd></div>
                      <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-bold text-ink">{formatINR(o.subtotal)}</dd></div>
                      {o.discount > 0 && <div className="flex justify-between"><dt>Coupon ({o.couponCode})</dt><dd className="font-bold text-ink">-{formatINR(o.discount)}</dd></div>}
                      <div className="flex justify-between"><dt>GST (5%)</dt><dd className="font-bold text-ink">{formatINR(o.gst)}</dd></div>
                      <div className="flex justify-between"><dt>Delivery</dt><dd className="font-bold text-ink">{o.delivery === 0 ? "Free" : formatINR(o.delivery)}</dd></div>
                      <div className="flex justify-between"><dt>Thali deposit</dt><dd className="font-bold text-ink">{formatINR(o.deposit)}</dd></div>
                      <div className="flex justify-between border-t border-ink/10 pt-1 font-extrabold text-ink"><dt>Total</dt><dd>{formatINR(o.total)}</dd></div>
                    </dl>
                    {o.riderName && <p className="mt-2 text-xs font-semibold text-soft">Rider: {o.riderName}</p>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Section>
      </div>
    </section>
  );
}
