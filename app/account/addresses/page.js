"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import PlateLoader from "@/components/ui/PlateLoader";
import AccessDenied from "@/components/ui/AccessDenied";
import BackButton from "@/components/ui/BackButton";
import AddressSection from "@/components/checkout/AddressSection";

/** Saved delivery addresses — managed here and reused at checkout. */
export default function AccountAddressesPage() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [selectedAddress, setSelectedAddress] = useState(null);

  useEffect(() => {
    if (ready && !user) router.replace("/login?next=/account/addresses");
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-24 w-24" />
      </div>
    );
  }
  if (user.role !== "customer") return <AccessDenied requiredRole="customer" />;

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
