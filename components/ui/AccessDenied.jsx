"use client";

import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { ROLE_LABEL, hasRole, roleHome } from "@/lib/domain/roles";
import { IconArrow, IconShield } from "@/components/ui/icons";

/**
 * Shown only when a signed-in user opens a page their role cannot use.
 * Safety net: if the user's role actually matches the required one
 * (e.g. state updated a tick late), this renders nothing instead of a
 * false denial — RoleGuard normally handles that case before we get here.
 * (The API still enforces RBAC server-side — this is the page-level UX.)
 */
export default function AccessDenied({ requiredRole }) {
  const { user } = useAuth();

  if (requiredRole && hasRole(user, requiredRole)) return null;

  const mine = user?.role ? ROLE_LABEL[user.role] || null : null;
  const needed = requiredRole ? ROLE_LABEL[requiredRole] || requiredRole : null;

  return (
    <section className="shell flex min-h-[70vh] flex-col items-center justify-center pb-10 pt-[70px] text-center sm:pt-[72px]">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 text-accent">
        <IconShield width={30} height={30} />
      </span>
      <h1 className="balance mt-6 text-3xl font-extrabold tracking-tight">You don&apos;t have access to this page</h1>
      <p className="pretty mt-4 max-w-md text-base leading-relaxed text-soft">
        {needed ? (
          <>This page is for the <strong>{needed}</strong> role{mine ? <> — you&apos;re signed in as <strong>{mine}</strong></> : null}.</>
        ) : (
          <>Your signed-in role can&apos;t open this page.</>
        )}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
        <Link
          href={roleHome(user?.role)}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 text-base font-extrabold text-onaccent shadow-glow transition-transform hover:scale-[1.03] active:scale-95"
        >
          Go to my page <IconArrow width={18} height={18} />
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
