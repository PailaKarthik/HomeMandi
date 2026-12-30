import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Restaurants and riders see only their own entries; admins see all. */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["restaurant", "delivery", "admin"]);
  const role = user.role.trim().toLowerCase();
  const offset = Math.max(0, parseInt(new URL(req.url).searchParams.get("offset"), 10) || 0);
  const params = role === "admin" ? [] : [user.id, role === "delivery" ? "rider" : "restaurant"];
  const where = role === "admin" ? "" : "WHERE l.recipient_user_id = $1 AND l.account_type = $2";

  const { rows: totals } = await query(
    `SELECT l.account_type AS "accountType", l.status, COUNT(*)::int AS count, SUM(l.amount)::int AS amount
       FROM earnings_ledger l ${where} GROUP BY 1, 2`,
    params
  );
  const { rows: entries } = await query(
    `SELECT l.id, o.public_id AS "orderNumber", l.account_type AS "accountType", l.amount, l.status,
            l.created_at AS "deliveredAt", l.paid_at AS "paidAt"
       FROM earnings_ledger l JOIN orders o ON o.id = l.order_id ${where}
      ORDER BY l.created_at DESC, l.id LIMIT 50 OFFSET $${params.length + 1}`,
    [...params, offset]
  );
  return ok({ totals, entries });
});
