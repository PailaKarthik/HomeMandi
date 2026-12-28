"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/client/api-client";
import { formatDateTime } from "@/lib/domain/format";
import PlateLoader from "@/components/ui/PlateLoader";
import FilterSelect from "@/components/ui/FilterSelect";
import { AdminError, btnCls, dangerBtnCls, primaryBtnCls, useAdminList } from "./ui";
import AdminRestaurants from "./AdminRestaurants";

const STATUS_STYLE = {
  pending: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  approved: "bg-green-600/10 text-green-600 dark:text-green-400",
  rejected: "bg-red-500/10 text-red-600 dark:text-red-400",
};

function Row({ label, children }) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-soft">{label}</dt>
      <dd className="text-right font-bold">{children}</dd>
    </div>
  );
}

export default function PartnerApplications() {
  const { items, error, busyId, act, mergeItem } = useAdminList("/api/admin/applications", "applications");
  const [filter, setFilter] = useState("pending");
  const [confirmRejectId, setConfirmRejectId] = useState(null);

  if (items === null) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <PlateLoader className="h-24 w-24" />
      </div>
    );
  }

  const visible = items.filter((a) => filter === "all" || a.status === filter);
  const counts = {
    pending: items.filter((a) => a.status === "pending").length,
    approved: items.filter((a) => a.status === "approved").length,
    rejected: items.filter((a) => a.status === "rejected").length,
  };

  const decide = (a, action) =>
    act(
      `app-${a.id}`,
      () => apiFetch(`/api/admin/applications/${a.id}`, { method: "POST", body: { action } }),
      (res) => {
        mergeItem(a.id, { status: res.status, restaurantId: res.restaurantId || a.restaurantId, decidedAt: new Date().toISOString() });
        setConfirmRejectId(null);
      }
    );

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">Restaurant requests</h2>
      <AdminError error={error} />

      <div className="mt-4">
        <FilterSelect
          label="Status"
          value={filter}
          defaultValue="pending"
          onChange={setFilter}
          options={[
            { value: "pending", label: `Pending (${counts.pending})` },
            { value: "all", label: `All (${items.length})` },
            { value: "approved", label: `Approved (${counts.approved})` },
            { value: "rejected", label: `Rejected (${counts.rejected})` },
          ]}
        />
      </div>

      <div className="mt-4 space-y-3">
        {visible.length === 0 && (
          <p className="rounded-[18px] border border-dashed border-ink/20 bg-card p-8 text-center text-sm font-semibold text-soft">
            No {filter === "all" ? "" : `${filter} `}applications here.
          </p>
        )}
        {visible.map((a) => (
          <article key={a.id} className="rounded-[18px] border border-ink/10 bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-base font-extrabold tracking-tight">{a.restaurantName}</p>
                <p className="mt-0.5 text-xs font-semibold text-soft">
                  {a.city}{a.area ? ` · ${a.area}` : ""}{a.cuisine ? ` · ${a.cuisine}` : ""}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${STATUS_STYLE[a.status]}`}>
                {a.status}
              </span>
            </div>

            <dl className="mt-4 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
              <Row label="Owner name">{a.ownerName}</Row>
              <Row label="Applicant account">{a.applicantName} ({a.applicantRole})</Row>
              <Row label="Account email">{a.applicantEmail}</Row>
              <Row label="Account phone">{a.applicantPhone}</Row>
              <Row label="Account since">{a.accountCreatedAt ? formatDateTime(a.accountCreatedAt) : ""}</Row>
              <Row label="Contact email (form)">{a.email}</Row>
              <Row label="Phone (form)">{a.phone}</Row>
              <Row label="Alternate phone">{a.alternatePhone}</Row>
              <Row label="Full address">{[a.address, a.pincode].filter(Boolean).join(" — ")}</Row>
              <Row label="City / Area">{[a.city, a.area].filter(Boolean).join(" · ")}</Row>
              <Row label="Cuisine">{a.cuisine}</Row>
              <Row label="Opening time">{a.openingTime}</Row>
              <Row label="Closing time">{a.closingTime}</Row>
              <Row label="Delivery time shown">{a.deliveryTime}</Row>
              <Row label="Minimum order">₹{a.minOrder ?? 199}</Row>
              <Row label="Experience">{a.experience}</Row>
              <Row label="FSSAI number">{a.fssaiNumber}</Row>
              <Row label="GST number">{a.gstNumber}</Row>
              <Row label="Website">{a.website}</Row>
              <Row label="Instagram">{a.instagram}</Row>
              <Row label="Applied on">{formatDateTime(a.createdAt)}</Row>
              <Row label="Decided on">{a.decidedAt ? formatDateTime(a.decidedAt) : ""}</Row>
            </dl>
            {a.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.image} alt="" className="mt-3 h-36 w-full rounded-xl border border-ink/10 object-cover sm:w-80" />
            )}
            {a.message && <p className="pretty mt-3 rounded-xl bg-surface px-4 py-3 text-sm leading-relaxed text-soft">“{a.message}”</p>}

            {a.status === "pending" && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-4">
                <button type="button" disabled={busyId === `app-${a.id}`} onClick={() => decide(a, "approve")} className={primaryBtnCls}>
                  Approve &amp; create restaurant
                </button>
                {confirmRejectId === a.id ? (
                  <span className="flex items-center gap-1.5">
                    <button type="button" disabled={busyId === `app-${a.id}`} onClick={() => decide(a, "reject")} className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-500 disabled:opacity-50">
                      Confirm reject
                    </button>
                    <button type="button" onClick={() => setConfirmRejectId(null)} className={btnCls}>Keep</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmRejectId(a.id)} className={dangerBtnCls}>Reject</button>
                )}
              </div>
            )}
            {a.status === "approved" && a.restaurantId && (
              <p className="mt-4 border-t border-ink/10 pt-4 text-xs font-semibold text-soft">
                Restaurant created and the applicant now has the restaurant role. They manage their menu from the restaurant dashboard.
              </p>
            )}
            {a.status === "rejected" && (
              <p className="mt-4 border-t border-ink/10 pt-4 text-xs font-semibold text-soft">
                The applicant can apply again from the account page.
              </p>
            )}
          </article>
        ))}
      </div>

      <div className="mt-10">
        <AdminRestaurants />
      </div>
    </div>
  );
}
