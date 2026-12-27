"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/providers/AuthProvider";
import PlateLoader from "@/components/ui/PlateLoader";
import AddressSection from "@/components/checkout/AddressSection";
import BackButton from "@/components/ui/BackButton";
import { HelpDialog } from "@/components/layout/HelpButton";
import { IconArrow, IconBag, IconPin, IconStore } from "@/components/ui/icons";
import { ROLE_LABEL, roleHome } from "@/lib/domain/roles";

function HelpIcon() {
  return <span className="text-base font-extrabold leading-none">?</span>;
}

const rowCls =
  "group flex items-center gap-3.5 px-5 py-4 transition-colors hover:bg-accent/5";

function MenuRow({ href, Icon, label, sub, onClick }) {
  const inner = (
    <>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
        <Icon width={18} height={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold">{label}</span>
        {sub && <span className="block truncate text-xs font-medium text-soft">{sub}</span>}
      </span>
      <span className="shrink-0 text-soft transition-all group-hover:translate-x-0.5 group-hover:text-accent">
        <IconArrow width={16} height={16} />
      </span>
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={`${rowCls} w-full text-left`}>{inner}</button>
  ) : (
    <Link href={href} className={rowCls}>{inner}</Link>
  );
}

export default function AccountPage() {
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);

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
  const isCustomer = !user.role || user.role === "customer";
  const detailRows = [
    ["Name", user.name],
    ["Email", user.email],
    ["Phone", user.phone || "Not added"],
  ];

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-xl"
      >
        <div className="flex items-center gap-3">
          <BackButton fallback="/" />
          <h1 className="text-3xl font-extrabold tracking-tight">My account</h1>
        </div>

        {/* user details */}
        <div className="mt-6 overflow-hidden rounded-[20px] border border-ink/10 bg-card">
          <div className="flex items-center gap-4 p-5 pb-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-flame text-2xl font-extrabold text-onaccent shadow-glow" aria-hidden>
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xl font-extrabold tracking-tight">{user.name}</p>
              <p className="truncate text-sm font-medium text-soft">{user.email}</p>
            </div>
            <span className="shrink-0 rounded-full bg-accent/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-accent">
              {ROLE_LABEL[user.role] || "Customer"}
            </span>
          </div>
          <dl className="divide-y divide-ink/10 border-t border-ink/10">
            {detailRows.map(([term, value]) => (
              <div key={term} className="flex items-baseline justify-between gap-4 px-5 py-3">
                <dt className="shrink-0 text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{term}</dt>
                <dd className="min-w-0 truncate text-sm font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* menu: orders, addresses, partner, help */}
        <nav aria-label="Account" className="mt-5 divide-y divide-ink/10 overflow-hidden rounded-[20px] border border-ink/10 bg-card">
          {!isCustomer && (
            <MenuRow href={roleHome(user.role)} Icon={IconStore} label="Dashboard" sub="Your work desk" />
          )}
          {isCustomer && <MenuRow href="/orders" Icon={IconBag} label="My orders" sub="Track and reorder" />}
          {isCustomer && (
            <MenuRow
              Icon={IconPin}
              label="Saved addresses"
              sub="Add, edit or delete addresses"
              onClick={() => document.getElementById("saved-addresses")?.scrollIntoView({ behavior: "smooth", block: "start" })}
            />
          )}
          <MenuRow href="/partner" Icon={IconStore} label="Partner" sub="Sell your food on Home Mandi" />
          <MenuRow Icon={HelpIcon} label="Help" sub="Questions & answers" onClick={() => setHelpOpen(true)} />
        </nav>

        {/* saved addresses */}
        {isCustomer && (
          <div id="saved-addresses" className="mt-5 scroll-mt-28 rounded-[20px] border border-ink/10 bg-card p-5">
            <h2 className="text-base font-extrabold tracking-tight">Saved addresses</h2>
            <p className="mt-1 text-sm font-medium text-soft">These are used at checkout. Tap an address to choose it.</p>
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

      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </section>
  );
}
