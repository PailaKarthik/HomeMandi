"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/providers/AuthProvider";
import PlateLoader from "@/components/ui/PlateLoader";
import AddressSection from "@/components/checkout/AddressSection";
import { IconArrow, IconBag, IconStore, IconTag, IconUtensils } from "@/components/ui/icons";

const LINKS = [
  { href: "/orders", label: "Your orders", Icon: IconBag },
  { href: "/offers", label: "Offers", Icon: IconTag },
  { href: "/partner", label: "Partner", Icon: IconStore },
  { href: "/mandis", label: "Mandis", Icon: IconUtensils },
  { href: "/restaurants", label: "Restaurants", Icon: IconUtensils },
];

export default function AccountPage() {
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const [selectedAddress, setSelectedAddress] = useState(null);

  useEffect(() => {
    if (ready && !user) router.replace("/login?next=/account");
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-28 w-28" />
      </div>
    );
  }

  const initial = (user.name || "D").trim().charAt(0).toUpperCase();
  const menuLinks =
    user.role && user.role !== "customer"
      ? [{ href: `/dashboard/${user.role}`, label: "Dashboard", Icon: IconStore }, ...LINKS]
      : LINKS;

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-xl"
      >
        {/* profile header */}
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-accent text-xl font-extrabold text-onaccent" aria-hidden>
            {initial}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-extrabold tracking-tight">{user.name}</h1>
            <p className="truncate text-sm font-medium text-soft">{user.email}</p>
          </div>
        </div>

        {/* simple menu — orders, offers, partner, browse */}
        <nav aria-label="Profile" className="mt-8 overflow-hidden rounded-[20px] border border-ink/10 bg-card">
          {menuLinks.map((link, i) => (
            <Link
              key={link.href + link.label}
              href={link.href}
              className={`group flex items-center gap-3.5 px-5 py-4 transition-colors hover:bg-accent/5 ${i > 0 ? "border-t border-ink/10" : ""}`}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
                <link.Icon width={17} height={17} />
              </span>
              <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{link.label}</span>
              <span className="shrink-0 text-soft transition-all group-hover:translate-x-0.5 group-hover:text-accent">
                <IconArrow width={16} height={16} />
              </span>
            </Link>
          ))}
        </nav>

        {/* details */}
        <div className="mt-6 rounded-[20px] border border-ink/10 bg-card p-5">
          <dl className="space-y-3 text-sm">
            {[
              ["Name", user.name],
              ["Email", user.email],
              ["Phone", user.phone || "Not added"],
              ["Role", user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : "Customer"],
            ].map(([term, value]) => (
              <div key={term} className="flex items-baseline justify-between gap-4">
                <dt className="shrink-0 font-medium text-soft">{term}</dt>
                <dd className="min-w-0 truncate font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* saved delivery addresses (customers) */}
        {user.role === "customer" && (
          <div className="mt-6 rounded-[20px] border border-ink/10 bg-card p-5">
            <h2 className="text-base font-extrabold tracking-tight">Saved addresses</h2>
            <p className="mt-1 text-sm font-medium text-soft">Add, edit or delete the addresses you order to.</p>
            <div className="mt-4">
              <AddressSection
                user={user}
                selectedId={selectedAddress?.id}
                onSelect={setSelectedAddress}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            logout();
            router.push("/");
          }}
          className="mt-6 w-full rounded-full border border-red-500/40 px-5 py-3 text-sm font-bold text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400 sm:w-auto sm:px-8"
        >
          Log out
        </button>
      </motion.div>
    </section>
  );
}
