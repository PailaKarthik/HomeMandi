import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * Sidebar badge counts in ONE request (pending partner applications +
 * pending restaurants) instead of downloading both full lists.
 */
export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(
    `SELECT
       (SELECT count(*)::int FROM partner_applications WHERE status = 'pending') AS applications,
       (SELECT count(*)::int FROM restaurants WHERE status = 'pending') AS restaurants`
  );
  return ok({ badges: rows[0] });
});
