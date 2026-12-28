"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import { ROLES } from "@/lib/domain/roles";
import PlateLoader from "@/components/ui/PlateLoader";
import FilterSelect from "@/components/ui/FilterSelect";
import { AdminError, Pager, btnCls, dangerBtnCls, inputCls, useAdminPaginatedList } from "./ui";

const ROLE_FILTERS = [
  { id: "all", label: "All roles" },
  { id: "customer", label: "Customers" },
  { id: "restaurant", label: "Restaurants" },
  { id: "delivery", label: "Delivery" },
  { id: "admin", label: "Admins" },
];

export default function AdminUsers() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const { items: users, error, busyId, act, mergeItem, removeItem, pagination, goToPage } = useAdminPaginatedList(
    "/api/admin/users",
    "users",
    { limit: 20, params: { role: roleFilter === "all" ? "" : roleFilter, q: debouncedQuery } }
  );

  if (users === null) {
    return <div className="flex min-h-[40vh] items-center justify-center"><PlateLoader className="h-24 w-24" /></div>;
  }

  const visible = users;

  const toggle = (u) => act(`u-${u.id}`, () => apiFetch(`/api/admin/users/${u.id}`, { method: "PATCH", body: { isActive: !u.isActive } }), (res) => mergeItem(u.id, res.user));
  const changeRole = (u, role) => act(`role-${u.id}`, () => apiFetch(`/api/admin/users/${u.id}`, { method: "PATCH", body: { role } }), (res) => mergeItem(u.id, res.user));
  const remove = (u) => {
    setConfirmRemoveId(null);
    act(`del-${u.id}`, () => apiFetch(`/api/admin/users/${u.id}`, { method: "DELETE" }), (res) => removeItem(res.removed?.id || u.id));
  };

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">Users &amp; roles</h2>
      <AdminError error={error} />

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <input
          className={`${inputCls} max-w-sm`}
          placeholder="Search by name or email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search users"
        />
        <FilterSelect
          label="Role"
          value={roleFilter}
          defaultValue="all"
          onChange={setRoleFilter}
          align="right"
          options={ROLE_FILTERS.map((f) => ({ value: f.id, label: f.label }))}
        />
      </div>

      <div className="mt-3 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
        {visible.map((u, i) => (
          <div key={u.id} className={`flex flex-wrap items-center gap-3 px-5 py-3.5 ${i > 0 ? "border-t border-ink/10" : ""}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/10 text-sm font-extrabold text-accent" aria-hidden>
              {(u.name || "D").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                <span className="truncate">{u.name}</span>
                {user && u.id === user.id && (
                  <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-accent">You</span>
                )}
              </p>
              <p className="truncate text-xs font-semibold text-soft">{u.email}{u.phone ? ` · ${u.phone}` : ""}</p>
            </div>
            <span className={`text-xs font-bold ${u.isActive ? "text-green-600" : "text-red-500"}`}>{u.isActive ? "Active" : "Blocked"}</span>
            <label className="sr-only" htmlFor={`role-${u.id}`}>Role for {u.name}</label>
            <select
              id={`role-${u.id}`}
              value={u.role}
              disabled={busyId === `role-${u.id}` || (user && u.id === user.id)}
              onChange={(e) => changeRole(u, e.target.value)}
              className="rounded-full border border-ink/20 bg-surface px-3 py-1.5 text-xs font-bold capitalize outline-none transition-colors focus:border-accent disabled:opacity-50"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            {(!user || u.id !== user.id) && (
              <>
                <button type="button" disabled={busyId === `u-${u.id}`} onClick={() => toggle(u)} className={btnCls}>
                  {u.isActive ? "Block" : "Unblock"}
                </button>
                {confirmRemoveId === u.id ? (
                  <span className="flex items-center gap-1.5">
                    <button type="button" disabled={busyId === `del-${u.id}`} onClick={() => remove(u)} className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-500 disabled:opacity-50">
                      Confirm remove
                    </button>
                    <button type="button" onClick={() => setConfirmRemoveId(null)} className={btnCls}>Keep</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmRemoveId(u.id)} className={dangerBtnCls}>Remove</button>
                )}
              </>
            )}
          </div>
        ))}
        {visible.length === 0 && <p className="p-5 text-sm font-semibold text-soft">No users match your search.</p>}
      </div>

      <Pager pagination={pagination} onPage={goToPage} busy={!users} />
    </div>
  );
}
