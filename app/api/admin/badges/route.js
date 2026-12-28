import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * Sidebar badge counts in ONE request: pending restaurant requests,
 * pending delivery requests, and open user complaints.
 */
export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(
    `SELECT
       (SELECT count(*)::int FROM partner_applications WHERE status = 'pending') AS applications,
       (SELECT count(*)::int FROM delivery_applications WHERE status = 'pending') AS "deliveryApplications",
       (SELECT count(*)::int FROM complaints WHERE status = 'open') AS complaints`
  );
  return ok({ badges: rows[0] });
});
