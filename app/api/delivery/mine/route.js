import { query } from "@/lib/server/db";
import { ORDER_SELECT, shapeOrder } from "@/lib/server/orders";
import { route, ok, requireRole } from "@/lib/server/http";
import { parseOffsetParams, pageMeta } from "@/lib/server/pagination";

export const dynamic = "force-dynamic";

/**
 * Rider's deliveries, split for the dashboard:
 * - ?group=active  → everything assigned/picked up right now (small set,
 *   capped at 50, never paginated away)
 * - ?group=history → delivered/cancelled, offset paginated (?page=&limit=)
 * - (no group)     → all of the rider's deliveries, offset paginated
 * Returns { orders, pagination } with the matching total.
 */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["delivery"]);
  const { page, limit, offset } = parseOffsetParams(req, { defaultLimit: 20, maxLimit: 100 });
  const { searchParams } = new URL(req.url);
  const group = searchParams.get("group") || "";

  const statusSql =
    group === "active" ? "AND da.status IN ('assigned', 'picked_up')"
    : group === "history" ? "AND da.status IN ('delivered', 'cancelled')"
    : "";

  if (group === "active") {
    const { rows } = await query(
      `${ORDER_SELECT}
        WHERE da.rider_id = $1 ${statusSql}
        ORDER BY o.created_at DESC, o.id DESC LIMIT 50`,
      [user.id]
    );
    return ok({
      orders: rows.map(shapeOrder),
      pagination: pageMeta(rows.length, 1, Math.max(rows.length, 1)),
    });
  }

  const [countRes, pageRes] = await Promise.all([
    query(
      `SELECT count(*)::int AS n FROM delivery_assignments da WHERE da.rider_id = $1 ${statusSql}`,
      [user.id]
    ),
    query(
      `${ORDER_SELECT}
        WHERE da.rider_id = $1 ${statusSql}
        ORDER BY o.created_at DESC, o.id DESC LIMIT $2 OFFSET $3`,
      [user.id, limit, offset]
    ),
  ]);
  return ok({
    orders: pageRes.rows.map(shapeOrder),
    pagination: pageMeta(countRes.rows[0].n, page, limit),
  });
});
