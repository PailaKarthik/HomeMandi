"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import PlateLoader from "@/components/ui/PlateLoader";
import AccessDenied from "@/components/ui/AccessDenied";
import AdminShell from "@/components/admin/AdminShell";

/** Guard for /admin/* — admins only (the dashboard itself lives at "/"). */
export default function AdminLayout({ children }) {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !user) router.replace("/login?next=/overview");
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-24 w-24" />
      </div>
    );
  }
  if (user.role !== "admin") return <AccessDenied requiredRole="admin" />;

  return <AdminShell>{children}</AdminShell>;
}
