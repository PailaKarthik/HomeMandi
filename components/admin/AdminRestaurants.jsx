"use client";

import { apiFetch } from "@/lib/client/api-client";
import PlateLoader from "@/components/ui/PlateLoader";
import { AdminError, btnCls, primaryBtnCls, useAdminList } from "./ui";

/**
 * Live kitchens list (manage only). Restaurants are created ONLY by
 * approving a restaurant request on this page's requests section —
 * admins do not add restaurants by hand.
 */
export default function AdminRestaurants() {
  const { items: restaurants, error, busyId, act, mergeItem } = useAdminList("/api/admin/restaurants", "restaurants");

  if (restaurants === null) {
    return <div className="flex min-h-[30vh] items-center justify-center"><PlateLoader className="h-20 w-20" /></div>;
  }

  const setStatus = (id, status) =>
    act(`r-${id}`, () => apiFetch(`/api/admin/restaurants/${id}`, { method: "PATCH", body: { status } }), (res) => mergeItem(id, res.restaurant));

  return (
    <div>
      <h3 className="text-base font-extrabold tracking-tight">Live kitchens</h3>
      <AdminError error={error} />

      <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
        {restaurants.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No kitchens yet — approve a restaurant request above to create one.</p>}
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
                <button type="button" disabled={busyId === `r-${r.id}`} onClick={() => setStatus(r.id, "approved")} className={primaryBtnCls}>Approve</button>
              )}
              {r.status === "approved" && (
                <button type="button" disabled={busyId === `r-${r.id}`} onClick={() => setStatus(r.id, "suspended")} className={btnCls}>Suspend</button>
              )}
              {r.status !== "rejected" && (
                <button type="button" disabled={busyId === `r-${r.id}`} onClick={() => setStatus(r.id, "rejected")} className={btnCls}>Reject</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
