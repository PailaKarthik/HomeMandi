"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import PlateLoader from "@/components/ui/PlateLoader";
import { roleHome } from "@/lib/domain/roles";

export default function DashboardIndex() {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login?next=/dashboard");
    else router.replace(roleHome(user.role));
  }, [ready, user, router]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center pt-[70px]">
      <PlateLoader className="h-28 w-28" />
    </div>
  );
}
