"use client";

import { useRoleGuard, GuardLoader } from "@/components/ui/RoleGuard";
import AccessDenied from "@/components/ui/AccessDenied";
import AdminShell from "@/components/admin/AdminShell";

/** Guard for /admin/* — admins only (the dashboard itself lives at "/"). */
export default function AdminLayout({ children }) {
  const guard = useRoleGuard(["admin"], { nextPath: "/overview" });

  if (guard === "loading") return <GuardLoader />;
  if (guard === "denied") return <AccessDenied requiredRole="admin" />;

  return <AdminShell>{children}</AdminShell>;
}
