"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import PlateLoader from "@/components/ui/PlateLoader";

const ROLE_HOME = {
  admin: "/dashboard/admin",
  restaurant: "/dashboard/restaurant",
  delivery: "/dashboard/delivery",
  customer: "/orders",
};

export default function DashboardIndex() {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login?next=/dashboard");
    else router.replace(ROLE_HOME[user.role] || "/orders");
  }, [ready, user, router]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center pt-28">
      <PlateLoader className="h-28 w-28" />
    </div>
  );
}
