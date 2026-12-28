"use client";

import { useState } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useRoleGuard, GuardLoader } from "@/components/ui/RoleGuard";
import AccessDenied from "@/components/ui/AccessDenied";
import BackButton from "@/components/ui/BackButton";
import AddressSection from "@/components/checkout/AddressSection";

/** Saved delivery addresses — managed here and reused at checkout. */
export default function AccountAddressesPage() {
  const { user } = useAuth();
  const guard = useRoleGuard(["customer"], { nextPath: "/account/addresses" });
  const [selectedAddress, setSelectedAddress] = useState(null);

  if (guard === "loading") return <GuardLoader />;
  if (guard === "denied") return <AccessDenied requiredRole="customer" />;

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto max-w-xl">
        <div className="flex items-center gap-3">
          <BackButton fallback="/account" />
          <h1 className="text-3xl font-extrabold tracking-tight">Saved addresses</h1>
        </div>
        <div className="mt-6 rounded-[20px] border border-ink/10 bg-card p-5">
          <AddressSection
            user={user}
            selectedId={selectedAddress?.id}
            onSelect={setSelectedAddress}
          />
        </div>
      </div>
    </section>
  );
}
