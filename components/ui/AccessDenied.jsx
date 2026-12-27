"use client";

import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { ROLE_LABEL, roleHome } from "@/lib/domain/roles";
import { IconArrow, IconShield } from "@/components/ui/icons";

/**
 * Shown when a signed-in user opens a page their role cannot access.
 * (The API still enforces RBAC server-side — this is the page-level UX.)
 */
export default function AccessDenied({ requiredRole }) {
  const { user } = useAuth();
  const mine = user?.role ? ROLE_LABEL[user.role] || user.role : null;
  const needed = requiredRole ? ROLE_LABEL[requiredRole] || requiredRole : null;

  return (
    <section className="shell flex min-h-[70vh] flex-col items-center justify-center pb-20 pt-28 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 text-accent">
        <IconShield width={30} height={30} />
      </span>
      <p className="mt-6 font-display text-6xl font-semibold italic leading-none text-accent">403</p>
      <h1 className="balance mt-4 text-3xl font-extrabold tracking-tight">
        This kitchen is <em className="font-display font-medium italic text-accent">closed to you</em>
      </h1>
      <p className="pretty mt-4 max-w-md text-base leading-relaxed text-soft">
        {needed ? (
          <>This page belongs to the <strong>{needed}</strong> role{mine ? <> — you&apos;re signed in as <strong>{mine}</strong></> : null}.</>
        ) : (
          <>Your role doesn&apos;t have access to this page.</>
        )}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
        <Link
          href={roleHome(user?.role)}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 text-base font-extrabold text-onaccent shadow-glow transition-transform hover:scale-[1.03] active:scale-95"
        >
          Go to my dashboard <IconArrow width={18} height={18} />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center rounded-full border border-ink/20 px-7 py-4 text-base font-extrabold transition-colors hover:border-accent/60 hover:text-accent"
        >
          Back home
        </Link>
      </div>
    </section>
  );
}
