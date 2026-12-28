"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/domain/format";
import PlateLoader from "@/components/ui/PlateLoader";
import FilterSelect from "@/components/ui/FilterSelect";
import { IconArrow, IconStar } from "@/components/ui/icons";
import { AdminError, Pager, useAdminPaginatedList } from "./ui";

/**
 * Every restaurant with its live numbers (orders, revenue, rating,
 * menu). Clicking one opens its full detail page.
 */
export default function AdminRestaurantAnalytics() {
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const { items, error, pagination, goToPage, meta } = useAdminPaginatedList(
    "/api/admin/restaurants",
    "restaurants",
    { limit: 20, params: { status: status === "all" ? "" : status, q: debouncedQuery } }
  );

  if (items === null) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <PlateLoader className="h-24 w-24" />
      </div>
    );
  }

  const visible = items;
  const totals = meta?.totals || { kitchens: 0, orders: 0, revenue: 0 };

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">Restaurants</h2>
      <p className="mt-1 text-sm font-semibold text-soft">
        {totals.kitchens} kitchens · {totals.orders} orders · {formatINR(totals.revenue)} revenue. Tap a restaurant for its full details.
      </p>
      <AdminError error={error} />

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <FilterSelect
          label="Status"
          value={status}
          defaultValue="all"
          onChange={setStatus}
          options={[
            { value: "all", label: `All (${totals.kitchens})` },
            { value: "approved", label: "Approved / live" },
            { value: "pending", label: "Pending" },
            { value: "suspended", label: "Suspended" },
            { value: "rejected", label: "Rejected" },
          ]}
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, city, owner…"
          aria-label="Search restaurants"
          className="w-full rounded-xl border border-ink/15 bg-surface px-3.5 py-2.5 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent sm:w-64"
        />
      </div>

      <div className="mt-4 space-y-3">
        {visible.length === 0 && (
          <p className="rounded-[18px] border border-dashed border-ink/20 bg-card p-8 text-center text-sm font-semibold text-soft">
            No restaurants match this.
          </p>
        )}
        {visible.map((r) => (
          <Link
            key={r.id}
            href={`/admin/restaurants/${r.id}`}
            className="flex flex-wrap items-center gap-4 rounded-[18px] border border-ink/10 bg-card p-4 transition-colors hover:border-accent/50 sm:p-5"
          >
            {r.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.image} alt="" className="h-14 w-16 shrink-0 rounded-xl border border-ink/10 object-cover" />
            ) : (
              <span className="grid h-14 w-16 shrink-0 place-items-center rounded-xl bg-accent/10 text-[10px] font-extrabold uppercase text-accent">Kitchen</span>
            )}
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-extrabold tracking-tight">
                {r.name}
                <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">{r.status}</span>
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold text-soft">
                {[r.city, r.area, r.cuisine].filter(Boolean).join(" · ")}
                {r.ownerEmail ? ` · owner ${r.ownerEmail}` : " · no owner linked"}
              </p>
              <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-soft">
                <span><strong className="text-ink">{r.analytics?.orders ?? 0}</strong> orders ({r.analytics?.delivered ?? 0} delivered)</span>
                <span><strong className="text-ink">{formatINR(r.analytics?.revenue ?? 0)}</strong> revenue</span>
                <span className="inline-flex items-center gap-1 text-accent"><IconStar width={12} height={12} /> {r.rating} ({r.reviews})</span>
                <span><strong className="text-ink">{r.analytics?.activeMenuItems ?? 0}/{r.analytics?.menuItems ?? 0}</strong> dishes active</span>
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-bold text-canvas">
              View details <IconArrow width={13} height={13} />
            </span>
          </Link>
        ))}
      </div>

      <Pager pagination={pagination} onPage={goToPage} busy={!items} />
    </div>
  );
}
