"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import { uploadImageFile } from "@/lib/client/media-upload";
import { formatINR } from "@/lib/domain/format";
import PlateLoader from "@/components/ui/PlateLoader";
import { useRoleGuard } from "@/components/ui/RoleGuard";
import AccessDenied from "@/components/ui/AccessDenied";
import BackButton from "@/components/ui/BackButton";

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

export default function RestaurantDashboard() {
  const { user, ready } = useAuth();
  const guard = useRoleGuard(["restaurant"], { nextPath: "/dashboard/restaurant" });
  const router = useRouter();
  const [restaurants, setRestaurants] = useState(null);
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [applyForm, setApplyForm] = useState({ name: "", city: "Hyderabad", area: "", cuisine: "", tagline: "", minOrder: "199" });
  const [applyImage, setApplyImage] = useState(""); // uploaded restaurant photo URL
  const [itemForm, setItemForm] = useState({ name: "", description: "", price: "", tag: "Main", veg: false, serves: "Serves 1" });
  const [itemImage, setItemImage] = useState(""); // uploaded dish photo URL
  const [uploadingImage, setUploadingImage] = useState(false);

  // Upload a photo to object storage (server-side) and keep its URL.
  const pickImage = async (file, apply) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      apply(await uploadImageFile(file));
      setError("");
    } catch (err) {
      setError(err.message);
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
    if (!user) router.replace("/login?next=/dashboard/restaurant");
    // wrong role: AccessDenied renders below (no silent bounce)
  }, [ready, user, router]);

  const load = useCallback(async () => {
    try {
      const me = await apiFetch("/api/restaurant/me");
      setRestaurants(me.restaurants || []);
      setError("");
      if (me.restaurants?.length) {
        const [menuData, orderData] = await Promise.all([
          apiFetch("/api/restaurant/menu"),
          apiFetch("/api/restaurant/orders"),
        ]);
        setMenu(menuData.items || []);
        setOrders(orderData.orders || []);
      }
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "restaurant") load();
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
        setItemForm({ name: "", description: "", price: "", tag: "Main", veg: false, serves: "Serves 1" });
        setItemImage("");
      })
    );
  };

  const savePrice = (item) => (e) => {
    e.preventDefault();
    const price = Number(new FormData(e.currentTarget).get("price"));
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
  if (restaurants === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-28 w-28" />
      </div>
    );
  }

  const primary = restaurants[0];

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center gap-3">
          <BackButton fallback="/account" />
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Restaurant dashboard</h1>
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        {!primary ? (
          <form onSubmit={apply} className="mt-8 rounded-[20px] border border-ink/10 bg-card p-6">
            <h2 className="text-lg font-extrabold tracking-tight">Apply to list your restaurant</h2>
            <p className="mt-1 text-sm font-medium text-soft">Our admin team reviews every application before it goes live.</p>
            <div className="mt-5">
              {imagePicker(applyImage, setApplyImage, "Upload restaurant photo")}
            </div>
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
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[18px] border border-ink/10 bg-card px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold">{primary.name}</p>
                <p className="truncate text-xs font-semibold text-soft">{primary.city} · {primary.cuisine}</p>
              </div>
              <span className="rounded-full bg-accent/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{primary.status}</span>
            </div>
            {primary.status === "pending" && (
              <p className="mt-3 rounded-xl bg-accent/10 px-4 py-3 text-sm font-semibold text-accent">
                Your restaurant is under review. You can prepare the menu meanwhile — orders open once approved.
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Menu items", menu.length],
                ["Active dishes", menu.filter((m) => m.isActive).length],
                ["Orders", orders.length],
                ["Needs action", orders.filter((o) => ["placed", "confirmed", "preparing", "ready"].includes(o.status)).length],
              ].map(([label, value]) => (
                <div key={label} className="rounded-[18px] border border-ink/10 bg-card p-4">
                  <p className="text-2xl font-extrabold leading-none tracking-tight">{value}</p>
                  <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{label}</p>
                </div>
              ))}
            </div>

            <h2 className="mt-10 text-lg font-extrabold tracking-tight">Menu</h2>
            <form onSubmit={addItem} className="mt-4 grid gap-2.5 rounded-[18px] border border-ink/10 bg-card p-4 sm:grid-cols-[1fr_110px_130px_auto] sm:p-5">
              <input required className={inputCls} placeholder="Dish name" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} aria-label="Dish name" />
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
              <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-4">
                <input type="checkbox" checked={itemForm.veg} onChange={(e) => setItemForm({ ...itemForm, veg: e.target.checked })} className="h-4 w-4 accent-amber-600" />
                Vegetarian
              </label>
              <div className="sm:col-span-4">
                {imagePicker(itemImage, setItemImage, "Upload dish photo (optional)")}
              </div>
            </form>

            <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
              {menu.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No dishes yet — add your first one above.</p>}
              {menu.map((item, i) => (
                <div key={item.id} className={`flex flex-wrap items-center gap-3 px-5 py-3.5 ${i > 0 ? "border-t border-ink/10" : ""} ${!item.isActive ? "opacity-60" : ""}`}>
                  {item.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt="" className="h-10 w-14 shrink-0 rounded-lg border border-ink/10 object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{item.name}</p>
                    <p className="truncate text-xs font-semibold text-soft">{item.tag} · {item.veg ? "Veg" : "Non-veg"}</p>
                  </div>
                  <form onSubmit={savePrice(item)} className="flex items-center gap-1.5">
                    <span className="text-sm font-bold">₹</span>
                    <input
                      name="price"
                      type="number"
                      min="0"
                      defaultValue={item.price}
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

            <h2 className="mt-10 text-lg font-extrabold tracking-tight">Orders</h2>
            <div className="mt-4 space-y-3">
              {orders.length === 0 && (
                <p className="rounded-[18px] border border-dashed border-ink/20 bg-card p-6 text-sm font-semibold text-soft">
                  No orders yet. They will appear here the moment customers order.
                </p>
              )}
              {orders.map((o) => (
                <article key={o.id} className="rounded-[18px] border border-ink/10 bg-card p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-display font-semibold">{o.publicId}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-soft">
                      {o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                    </span>
                    <span className="text-sm font-bold">{formatINR(o.total)}</span>
                    <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{o.status}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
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
                    {o.status === "delivered" && <span className="text-xs font-semibold text-green-600">Delivered ✓</span>}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
