"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import { uploadImageFile } from "@/lib/client/media-upload";
import { formatINR, formatDateTime } from "@/lib/domain/format";
import { STATUS_LABEL } from "@/lib/domain/order-status";
import PlateLoader from "@/components/ui/PlateLoader";
import { useRoleGuard } from "@/components/ui/RoleGuard";
import AccessDenied from "@/components/ui/AccessDenied";
import FilterSelect from "@/components/ui/FilterSelect";
import SectionTabs from "@/components/dashboard/SectionTabs";
import EarningsPanel from "@/components/dashboard/EarningsPanel";
import LoadMoreButton from "@/components/ui/LoadMoreButton";
import { IconStar } from "@/components/ui/icons";

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-3.5 py-2.5 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";
const btnCls =
  "rounded-full border border-ink/20 px-3.5 py-1.5 text-xs font-bold transition-colors hover:border-accent hover:text-accent disabled:opacity-50";
const primaryBtnCls =
  "rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50";

const NEXT_ACTIONS = {
  placed: [
    { status: "confirmed", label: "Confirm order" },
    { status: "cancelled", label: "Cancel" },
  ],
  confirmed: [{ status: "preparing", label: "Start preparing" }],
  preparing: [{ status: "ready", label: "Mark ready" }],
};

const ORDER_FILTERS = [
  { value: "all", label: "All orders" },
  { value: "action", label: "Needs action" },
  { value: "placed", label: "Placed" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparing", label: "Preparing" },
  { value: "ready", label: "Ready" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

function StatCard({ label, value, sub }) {
  return (
    <div className="rounded-[18px] border border-ink/10 bg-card p-3.5 sm:p-4">
      <p className="truncate text-xl font-extrabold leading-none tracking-tight sm:text-2xl">{value}</p>
      <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{label}</p>
      {sub && <p className="mt-1 text-[11px] font-semibold text-soft">{sub}</p>}
    </div>
  );
}

function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  return (
    <div role="alert" className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3">
      <p className="min-w-0 flex-1 text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-500">
          Try again
        </button>
      )}
    </div>
  );
}

/**
 * Restaurant owner dashboard — rendered at "/" for the restaurant role
 * and at /dashboard/restaurant. No back button: this is their home.
 */
export default function RestaurantDashboard() {
  const { user, ready } = useAuth();
  const guard = useRoleGuard(["restaurant"], { nextPath: "/" });
  const router = useRouter();
  const [restaurants, setRestaurants] = useState(null);
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [topDishes, setTopDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [orderFilter, setOrderFilter] = useState("all");
  const orderFilterRef = useRef("all");
  orderFilterRef.current = orderFilter;
  const [ordersPagination, setOrdersPagination] = useState(null);
  const [ordersPage, setOrdersPage] = useState(1);
  const [loadingMoreOrders, setLoadingMoreOrders] = useState(false);
  const ordersBooted = useRef(false);
  const [section, setSection] = useState("overview"); // overview | orders | menu
  const [applyForm, setApplyForm] = useState({ name: "", city: "Hyderabad", area: "", cuisine: "", tagline: "", minOrder: "199" });
  const [applyImage, setApplyImage] = useState("");
  const [itemForm, setItemForm] = useState({ name: "", description: "", price: "", tag: "Main", veg: false, serves: "Serves 1", time: "30 min" });
  const [itemImage, setItemImage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  const pickImage = async (file, apply) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      apply(await uploadImageFile(file));
      setError("");
    } catch (err) {
      setError(err.message || "Photo upload failed. Please try again.");
    } finally {
      setUploadingImage(false);
    }
  };

  const imagePicker = (value, apply, label) => (
    <label className="block cursor-pointer overflow-hidden rounded-xl border border-dashed border-ink/25 bg-surface transition-colors hover:border-accent">
      {value ? (
        <span className="relative block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt={label} className="h-28 w-full object-cover" />
          <span className="absolute right-2 top-2 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold text-onaccent">
            Photo uploaded — tap to change
          </span>
        </span>
      ) : (
        <span className="flex flex-col items-center gap-1 px-4 py-6 text-center">
          <span className="text-sm font-extrabold">{uploadingImage ? "Uploading…" : label}</span>
          <span className="text-xs font-semibold text-soft">JPG, PNG, WebP, GIF or AVIF</span>
        </span>
      )}
      <input
        type="file" accept="image/*" className="sr-only" disabled={uploadingImage}
        onChange={(e) => { pickImage(e.target.files?.[0], apply); e.target.value = ""; }}
        aria-label={label}
      />
    </label>
  );

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login?next=/");
    // wrong role: AccessDenied renders below (no silent bounce)
  }, [ready, user, router]);

  // One offset page of orders (status filter runs server-side).
  const loadOrders = useCallback(async (page, append = false) => {
    const data = await apiFetch(
      `/api/restaurant/orders?page=${page}&limit=20&status=${encodeURIComponent(orderFilterRef.current)}`
    );
    setOrdersPagination(data.pagination || null);
    setOrdersPage(page);
    setOrders((prev) =>
      append
        ? [...prev, ...(data.orders || []).filter((o) => !prev.some((x) => x.id === o.id))]
        : data.orders || []
    );
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const me = await apiFetch("/api/restaurant/me");
      setRestaurants(me.restaurants || []);
      setError("");
      if (me.restaurants?.length) {
        const [menuData, statsData] = await Promise.all([
          apiFetch("/api/restaurant/menu"),
          apiFetch("/api/restaurant/stats"),
        ]);
        setMenu(menuData.items || []);
        setStats(statsData.stats || null);
        setTopDishes(statsData.topDishes || []);
        await loadOrders(1, false);
      } else {
        setMenu([]); setOrders([]); setStats(null); setTopDishes([]);
      }
    } catch (err) {
      setError(err.message || "Could not load your dashboard. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [loadOrders]);

  // Status filter changed: fetch page 1 for the new filter (skip first run —
  // load() already fetched it). Errors surface through the load() path on
  // Refresh; a failed filter fetch keeps the previous list visible.
  useEffect(() => {
    if (!ordersBooted.current) { ordersBooted.current = true; return; }
    if (user?.role !== "restaurant") return;
    loadOrders(1, false).catch(() => {});
  }, [orderFilter, user?.role, loadOrders]);

  const loadMoreOrders = async () => {
    if (!ordersPagination?.hasNext || loadingMoreOrders) return;
    setLoadingMoreOrders(true);
    try {
      await loadOrders(ordersPage + 1, true);
    } catch (err) {
      setError(err.message || "Could not load more orders.");
    } finally {
      setLoadingMoreOrders(false);
    }
  };

  useEffect(() => {
    if (user?.role === "restaurant") load();
  }, [user, load]);

  const act = async (key, fn) => {
    setBusyId(key);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const apply = (e) => {
    e.preventDefault();
    act("apply", () =>
      apiFetch("/api/restaurant/apply", {
        method: "POST",
        body: { ...applyForm, minOrder: Number(applyForm.minOrder || 0), image: applyImage || undefined },
      }).then(() => setApplyImage(""))
    );
  };

  const addItem = (e) => {
    e.preventDefault();
    act("item-new", () =>
      apiFetch("/api/restaurant/menu", {
        method: "POST",
        body: { ...itemForm, price: Number(itemForm.price), image: itemImage || undefined },
      }).then(() => {
        setItemForm({ name: "", description: "", price: "", tag: "Main", veg: false, serves: "Serves 1", time: "30 min" });
        setItemImage("");
      })
    );
  };

  const savePrice = (item) => (e) => {
    e.preventDefault();
    const price = Number(new FormData(e.currentTarget).get("price"));
    if (!Number.isFinite(price) || price < 0) return setError("Enter a valid price.");
    act(`price-${item.id}`, () =>
      apiFetch(`/api/restaurant/menu/${item.id}`, { method: "PATCH", body: { price } })
    );
  };

  if (!ready || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-28 w-28" />
      </div>
    );
  }
  if (guard === "denied") return <AccessDenied requiredRole="restaurant" />;
  if (loading && restaurants === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-28 w-28" />
      </div>
    );
  }

  const primary = restaurants?.[0];
  // Orders are filtered server-side; `orders` holds the loaded pages.
  const visibleOrders = orders;

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 flex-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Restaurant dashboard</h1>
          <button type="button" onClick={load} disabled={loading} className={btnCls}>
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        <ErrorBox error={error} onRetry={load} />

        {!primary && !error ? (
          <form onSubmit={apply} className="mt-8 rounded-[20px] border border-ink/10 bg-card p-6">
            <h2 className="text-lg font-extrabold tracking-tight">Apply to list your restaurant</h2>
            <p className="mt-1 text-sm font-medium text-soft">Our admin team reviews every application before it goes live.</p>
            <div className="mt-5">{imagePicker(applyImage, setApplyImage, "Upload restaurant photo")}</div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input required className={inputCls} placeholder="Restaurant name" value={applyForm.name} onChange={(e) => setApplyForm({ ...applyForm, name: e.target.value })} aria-label="Restaurant name" />
              <input required className={inputCls} placeholder="City" value={applyForm.city} onChange={(e) => setApplyForm({ ...applyForm, city: e.target.value })} aria-label="City" />
              <input className={inputCls} placeholder="Area (e.g. Banjara Hills)" value={applyForm.area} onChange={(e) => setApplyForm({ ...applyForm, area: e.target.value })} aria-label="Area" />
              <input className={inputCls} placeholder="Cuisine (e.g. Yemeni Mandi)" value={applyForm.cuisine} onChange={(e) => setApplyForm({ ...applyForm, cuisine: e.target.value })} aria-label="Cuisine" />
              <input className={inputCls} placeholder="Short tagline" value={applyForm.tagline} onChange={(e) => setApplyForm({ ...applyForm, tagline: e.target.value })} aria-label="Tagline" />
              <input type="number" min="0" className={inputCls} placeholder="Minimum order ₹" value={applyForm.minOrder} onChange={(e) => setApplyForm({ ...applyForm, minOrder: e.target.value })} aria-label="Minimum order" />
            </div>
            <button type="submit" disabled={busyId === "apply"} className="mt-5 rounded-full bg-ink px-6 py-3 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50">
              Submit application
            </button>
          </form>
        ) : primary ? (
          <>
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[18px] border border-ink/10 bg-card px-5 py-4">
              {primary.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={primary.image} alt="" className="h-12 w-12 shrink-0 rounded-xl border border-ink/10 object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold">{primary.name}</p>
                <p className="truncate text-xs font-semibold text-soft">
                  {primary.city}{primary.area ? ` · ${primary.area}` : ""}{primary.cuisine ? ` · ${primary.cuisine}` : ""}
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-semibold text-soft">
                  <span className="inline-flex items-center gap-1 text-accent">
                    <IconStar width={12} height={12} /> {primary.rating} ({primary.reviews} reviews)
                  </span>
                  <span>Min order {formatINR(primary.minOrder)}</span>
                  <span>{primary.time}</span>
                </p>
              </div>
              <span className="rounded-full bg-accent/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{primary.status}</span>
            </div>
            {primary.status === "pending" && (
              <p className="mt-3 rounded-xl bg-accent/10 px-4 py-3 text-sm font-semibold text-accent">
                Your restaurant is under review. You can prepare the menu meanwhile — orders open once approved.
              </p>
            )}
            {primary.status === "suspended" && (
              <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
                Your restaurant is suspended and hidden from customers. Please contact the Home Mandi team.
              </p>
            )}
            {primary.status === "rejected" && (
              <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
                This restaurant application was not approved. Please contact the Home Mandi team for details.
              </p>
            )}

            <SectionTabs
              ariaLabel="Restaurant dashboard sections"
              value={section}
              onChange={setSection}
              tabs={[
                { id: "overview", label: "Overview" },
                { id: "orders", label: "Orders", count: stats ? stats.needsAction : orders.filter((o) => ["placed", "confirmed", "preparing", "ready"].includes(o.status)).length },
                { id: "menu", label: "Menu", count: menu.filter((m) => m.isActive).length },
                { id: "earnings", label: "Earnings" },
              ]}
            />

            {section === "earnings" && <EarningsPanel />}

            {section === "overview" && (
              <>
            <div className="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard label="Total revenue" value={stats ? formatINR(stats.revenue) : "—"} sub={stats ? `${formatINR(stats.revenueToday)} today` : undefined} />
              <StatCard label="Orders today" value={stats ? stats.ordersToday : "—"} sub={stats ? `${stats.totalOrders} all time` : undefined} />
              <StatCard label="Needs action" value={stats ? stats.needsAction : "—"} sub="Placed to ready" />
              <StatCard label="Avg order value" value={stats ? formatINR(stats.avgOrderValue) : "—"} sub={stats ? `${stats.itemsSold} items sold` : undefined} />
              <StatCard label="Delivered" value={stats ? stats.delivered : "—"} sub={stats ? `${formatINR(stats.revenue7d)} last 7 days` : undefined} />
              <StatCard label="Cancelled" value={stats ? stats.cancelled : "—"} />
              <StatCard label="Menu items" value={menu.length} sub={`${menu.filter((m) => m.isActive).length} active`} />
              <StatCard label="Rating" value={primary.rating ?? "—"} sub={`${primary.reviews} reviews`} />
            </div>

            {topDishes.length > 0 && (
              <p className="mt-3 rounded-[18px] border border-ink/10 bg-card px-5 py-4 text-sm font-semibold text-soft">
                <span className="font-extrabold text-ink">Best sellers: </span>
                {topDishes.map((d) => `${d.qty} × ${d.name}`).join(" · ")}
              </p>
            )}

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => { setOrderFilter("action"); setSection("orders"); }}
                className="rounded-[18px] border border-ink/10 bg-card p-5 text-left transition-colors hover:border-accent/50"
              >
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-soft">Orders needing action</p>
                <p className="mt-1.5 text-2xl font-extrabold leading-none tracking-tight">{stats ? stats.needsAction : "—"}</p>
                <p className="mt-1.5 text-xs font-bold text-accent">Open Orders section →</p>
              </button>
              <button
                type="button"
                onClick={() => setSection("menu")}
                className="rounded-[18px] border border-ink/10 bg-card p-5 text-left transition-colors hover:border-accent/50"
              >
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-soft">Menu</p>
                <p className="mt-1.5 text-2xl font-extrabold leading-none tracking-tight">{menu.filter((m) => m.isActive).length} active</p>
                <p className="mt-1.5 text-xs font-bold text-accent">Open Menu section →</p>
              </button>
            </div>
              </>
            )}

            {section === "orders" && (
              <>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-extrabold tracking-tight">Orders</h2>
                <p className="text-xs font-semibold text-soft">{visibleOrders.length} shown · {ordersPagination ? ordersPagination.total : orders.length} total</p>
              </div>
              <FilterSelect label="Show" value={orderFilter} defaultValue="all" onChange={setOrderFilter} options={ORDER_FILTERS} />
            </div>
            <div className="mt-4 space-y-3">
              {visibleOrders.length === 0 && (
                <p className="rounded-[18px] border border-dashed border-ink/20 bg-card p-6 text-sm font-semibold text-soft">
                  {orders.length === 0
                    ? "No orders yet. They will appear here the moment customers order."
                    : "No orders match this filter."}
                </p>
              )}
              {visibleOrders.map((o) => (
                <article key={o.id} className="rounded-[18px] border border-ink/10 bg-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-display font-semibold">{o.publicId}</span>
                    <span className="text-xs font-semibold text-soft">{formatDateTime(o.createdAt)}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-soft">
                      {o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                    </span>
                    <span className="text-sm font-bold">{formatINR(o.total)}</span>
                    <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{STATUS_LABEL[o.status] || o.status}</span>
                  </div>
                  <p className="mt-2 truncate text-xs font-semibold text-soft">
                    {o.customerName}{o.customerPhone ? ` · ${o.customerPhone}` : ""} · {o.address}{o.city ? `, ${o.city}` : ""}
                    {" · "}{o.paymentMethod === "cod" ? "Cash on delivery" : o.paymentMethod === "upi" ? "UPI" : "Card"} ({o.paymentStatus})
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {(NEXT_ACTIONS[o.status] || []).map((a) => (
                      <button
                        key={a.status}
                        type="button"
                        disabled={busyId === `o-${o.id}`}
                        onClick={() => act(`o-${o.id}`, () => apiFetch(`/api/restaurant/orders/${o.id}`, { method: "PATCH", body: { status: a.status } }))}
                        className={a.status === "cancelled" ? btnCls : primaryBtnCls}
                      >
                        {a.label}
                      </button>
                    ))}
                    {o.status === "ready" && <span className="text-xs font-semibold text-soft">Waiting for a rider to pick up.</span>}
                    {o.status === "picked_up" && <span className="text-xs font-semibold text-soft">Rider picked it up — on the way.</span>}
                    {o.status === "delivered" && <span className="text-xs font-semibold text-green-600">Delivered ✓</span>}
                  </div>
                </article>
              ))}
            </div>

            <LoadMoreButton hasMore={ordersPagination?.hasNext} loading={loadingMoreOrders} onLoad={loadMoreOrders} label="Load more orders" />
              </>
            )}

            {section === "menu" && (
              <>
            <div className="mt-2">
              <h2 className="text-lg font-extrabold tracking-tight">Menu</h2>
              <p className="text-xs font-semibold text-soft">{menu.filter((m) => m.isActive).length} active · {menu.length} total dishes</p>
            </div>
            <form onSubmit={addItem} className="mt-4 grid gap-2.5 rounded-[18px] border border-ink/10 bg-card p-4 sm:grid-cols-[1fr_110px_130px_auto] sm:p-5">
              <input required className={`${inputCls} col-span-2 sm:col-span-1`} placeholder="Dish name" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} aria-label="Dish name" />
              <input required type="number" min="0" className={inputCls} placeholder="Price ₹" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} aria-label="Price" />
              <select className={inputCls} value={itemForm.tag} onChange={(e) => setItemForm({ ...itemForm, tag: e.target.value })} aria-label="Category">
                <option>Starter</option>
                <option>Main</option>
                <option>Drink</option>
                <option>Veg main</option>
              </select>
              <button type="submit" disabled={busyId === "item-new"} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50">
                Add dish
              </button>
              <input className={`${inputCls} sm:col-span-4`} placeholder="Short description (optional)" value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} aria-label="Description" />
              <div className="grid grid-cols-2 gap-2.5 sm:col-span-4">
                <select className={inputCls} value={itemForm.serves} onChange={(e) => setItemForm({ ...itemForm, serves: e.target.value })} aria-label="Serves">
                  <option>Serves 1</option>
                  <option>Serves 2</option>
                  <option>Serves 3–4</option>
                  <option>Serves 5+</option>
                </select>
                <input className={inputCls} placeholder="Time (e.g. 30 min)" value={itemForm.time} onChange={(e) => setItemForm({ ...itemForm, time: e.target.value })} aria-label="Time" />
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-4">
                <input type="checkbox" checked={itemForm.veg} onChange={(e) => setItemForm({ ...itemForm, veg: e.target.checked })} className="h-4 w-4 accent-amber-600" />
                Vegetarian
              </label>
              <div className="sm:col-span-4">{imagePicker(itemImage, setItemImage, "Upload dish photo (optional)")}</div>
            </form>

            <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
              {menu.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No dishes yet — add your first one above.</p>}
              {menu.map((item, i) => (
                <div key={item.id} className={`flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5 ${i > 0 ? "border-t border-ink/10" : ""} ${!item.isActive ? "opacity-60" : ""}`}>
                  {item.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt="" className="h-10 w-14 shrink-0 rounded-lg border border-ink/10 object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{item.name}</p>
                    <p className="truncate text-xs font-semibold text-soft">{item.tag} · {item.veg ? "Veg" : "Non-veg"}{item.serves ? ` · ${item.serves}` : ""}</p>
                  </div>
                  <form onSubmit={savePrice(item)} className="flex items-center gap-1.5">
                    <span className="text-sm font-bold">₹</span>
                    <input
                      name="price" type="number" min="0" defaultValue={item.price}
                      aria-label={`Price for ${item.name}`}
                      className="w-20 rounded-lg border border-ink/15 bg-surface px-2 py-1.5 text-sm font-bold outline-none focus:border-accent"
                    />
                    <button type="submit" disabled={busyId === `price-${item.id}`} className={btnCls}>Save</button>
                  </form>
                  <button
                    type="button"
                    disabled={busyId === `tog-${item.id}`}
                    onClick={() => act(`tog-${item.id}`, () => apiFetch(`/api/restaurant/menu/${item.id}`, { method: "PATCH", body: { isActive: !item.isActive } }))}
                    className={btnCls}
                  >
                    {item.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              ))}
            </div>
              </>
            )}
          </>
        ) : null}
      </div>
    </section>
  );
}
