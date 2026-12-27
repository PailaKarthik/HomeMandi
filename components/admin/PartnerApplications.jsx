"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/client/api-client";
import { formatDateTime } from "@/lib/domain/format";
import PlateLoader from "@/components/ui/PlateLoader";
import { AdminError, btnCls, dangerBtnCls, primaryBtnCls, useAdminList } from "./ui";

const STATUS_STYLE = {
  pending: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  approved: "bg-green-600/10 text-green-600 dark:text-green-400",
  rejected: "bg-red-500/10 text-red-600 dark:text-red-400",
};

export default function PartnerApplications() {
  const { items, error, busyId, act } = useAdminList("/api/admin/applications", "applications");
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
    act(`app-${a.id}`, async () => {
      await apiFetch(`/api/admin/applications/${a.id}`, { method: "POST", body: { action } });
      setConfirmRejectId(null);
    });

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">Partner requests</h2>
      <p className="mt-1 text-sm font-medium text-soft">Restaurants apply from the Partner page. Approve to create their restaurant and give them the restaurant role.</p>
      <AdminError error={error} />

      <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter applications">
        {[
          ["pending", `Pending (${counts.pending})`],
          ["all", `All (${items.length})`],
          ["approved", `Approved (${counts.approved})`],
          ["rejected", `Rejected (${counts.rejected})`],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={filter === id}
            onClick={() => setFilter(id)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${filter === id ? "border-accent bg-accent text-onaccent" : "border-ink/15 bg-card text-soft hover:border-accent/60 hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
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
              <div className="flex justify-between gap-3"><dt className="text-soft">Owner</dt><dd className="font-bold">{a.ownerName}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-soft">Applicant account</dt><dd className="font-bold">{a.applicantName} ({a.applicantRole})</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-soft">Email</dt><dd className="font-bold">{a.email}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-soft">Phone</dt><dd className="font-bold">{a.phone}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-soft">Applied on</dt><dd className="font-bold">{formatDateTime(a.createdAt)}</dd></div>
              {a.decidedAt && (
                <div className="flex justify-between gap-3"><dt className="text-soft">Decided on</dt><dd className="font-bold">{formatDateTime(a.decidedAt)}</dd></div>
              )}
            </dl>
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
                The applicant can apply again from the Partner page.
              </p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
