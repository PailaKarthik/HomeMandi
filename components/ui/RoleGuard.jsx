"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { hasRole } from "@/lib/domain/roles";
import PlateLoader from "@/components/ui/PlateLoader";
import AccessDenied from "@/components/ui/AccessDenied";

/**
 * Single page-level RBAC guard used by every protected page.
 *
 * States (in order): still verifying the session → loader; signed out →
 * bounce to /login with a `next` back to this page; signed in with a
 * different role → AccessDenied; signed in with an allowed role →
 * children. Role comparison always goes through normalize/hasRole, so
 * casing/whitespace/legacy-cache differences can never produce a false
 * denial. (APIs still enforce the same rules server-side with the JWT.)
 */
export function useRoleGuard(allowedRoles, { nextPath } = {}) {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !user) {
      const next = nextPath || window.location.pathname;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [ready, user, router, nextPath]);

  if (!ready || !user) return "loading";
  return hasRole(user, ...allowedRoles) ? "ok" : "denied";
}

/** Loading placeholder shown while the session/role is being verified. */
export function GuardLoader() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center pt-[70px]">
      <PlateLoader className="h-28 w-28" />
    </div>
  );
}

/**
 * Wrapper for pages whose whole content needs one role:
 * <RoleGuard roles={["customer"]}>…page…</RoleGuard>
 */
export default function RoleGuard({ roles, nextPath, children }) {
  const state = useRoleGuard(roles, { nextPath });
  if (state === "denied") return <AccessDenied requiredRole={roles[0]} />;
  if (state !== "ok") return <GuardLoader />;
  return children;
}
