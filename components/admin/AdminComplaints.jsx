"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/client/api-client";
import { formatDateTime } from "@/lib/domain/format";
import PlateLoader from "@/components/ui/PlateLoader";
import FilterSelect from "@/components/ui/FilterSelect";
import { AdminError, Pager, btnCls, dangerBtnCls, inputCls, primaryBtnCls, useAdminPaginatedList } from "./ui";

const CATEGORY_LABEL = {
  order: "Order",
  delivery: "Delivery",
  payment: "Payment",
  account: "Account",
  food_quality: "Food quality",
  other: "Other",
};

export default function AdminComplaints() {
  const [filter, setFilter] = useState("open");
  const { items, error, busyId, act, mergeItem, removeItem, pagination, goToPage, meta } = useAdminPaginatedList(
    "/api/admin/complaints",
    "complaints",
    { limit: 20, params: { status: filter === "all" ? "" : filter } }
  );
  const [notes, setNotes] = useState({}); // complaintId -> draft admin note

  if (items === null) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <PlateLoader className="h-24 w-24" />
      </div>
    );
  }

  const visible = items;
  const counts = meta?.counts || { open: 0, resolved: 0, total: 0 };
  const openCount = counts.open;

  // Status changes move the row between filter views: refetch the page.
  const setStatus = (c, status) =>
    act(`complaint-${c.id}`, () => apiFetch(`/api/admin/complaints/${c.id}`, { method: "PATCH", body: { status } }));

  const saveNote = (c) =>
    act(
      `complaint-${c.id}`,
      () => apiFetch(`/api/admin/complaints/${c.id}`, { method: "PATCH", body: { adminNote: notes[c.id] ?? c.adminNote ?? "" } }),
      (res) => mergeItem(c.id, res.complaint)
    );

  const remove = (c) =>
    act(`complaint-${c.id}`, () => apiFetch(`/api/admin/complaints/${c.id}`, { method: "DELETE" }), () => removeItem(c.id));

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">User complaints</h2>
      <AdminError error={error} />

      <div className="mt-4">
        <FilterSelect
          label="Status"
          value={filter}
          defaultValue="open"
          onChange={setFilter}
          options={[
            { value: "open", label: `Open (${openCount})` },
            { value: "all", label: `All (${counts.total})` },
            { value: "resolved", label: `Resolved (${counts.resolved})` },
          ]}
        />
      </div>

      <div className="mt-4 space-y-3">
        {visible.length === 0 && (
          <p className="rounded-[18px] border border-dashed border-ink/20 bg-card p-8 text-center text-sm font-semibold text-soft">
            No {filter === "all" ? "" : `${filter} `}complaints here.
          </p>
        )}
        {visible.map((c) => (
          <article key={c.id} className="rounded-[18px] border border-ink/10 bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-base font-extrabold tracking-tight">
                  {CATEGORY_LABEL[c.category] || c.category}
                  <span className="ml-2 text-xs font-bold text-soft">{formatDateTime(c.createdAt)}</span>
                </p>
                <p className="mt-0.5 text-xs font-semibold text-soft">
                  {c.userName} · {c.userEmail} · {c.userRole}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${c.status === "open" ? "bg-amber-500/15 text-amber-600 dark:text-amber-400" : "bg-green-600/10 text-green-600 dark:text-green-400"}`}>
                {c.status}
              </span>
            </div>

            <p className="pretty mt-3 rounded-xl bg-surface px-4 py-3 text-sm leading-relaxed text-ink/85">{c.message}</p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <input
                className={`${inputCls} max-w-sm`}
                placeholder="Admin note (optional)"
                value={notes[c.id] ?? c.adminNote ?? ""}
                onChange={(e) => setNotes((n) => ({ ...n, [c.id]: e.target.value }))}
                aria-label="Admin note"
              />
              <button type="button" disabled={busyId === `complaint-${c.id}`} onClick={() => saveNote(c)} className={btnCls}>Save note</button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-4">
              {c.status === "open" ? (
                <button type="button" disabled={busyId === `complaint-${c.id}`} onClick={() => setStatus(c, "resolved")} className={primaryBtnCls}>Mark resolved</button>
              ) : (
                <button type="button" disabled={busyId === `complaint-${c.id}`} onClick={() => setStatus(c, "open")} className={btnCls}>Reopen</button>
              )}
              <button type="button" disabled={busyId === `complaint-${c.id}`} onClick={() => remove(c)} className={dangerBtnCls}>Delete</button>
            </div>
          </article>
        ))}
      </div>

      <Pager pagination={pagination} onPage={goToPage} busy={!items} />
    </div>
  );
}
