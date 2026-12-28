import { query } from "@/lib/server/db";
import { ORDER_SELECT, shapeOrder } from "@/lib/server/orders";
import { route, ok, requireRole } from "@/lib/server/http";
import { parseOffsetParams, pageMeta } from "@/lib/server/pagination";
import { STATUS_LABEL } from "@/lib/domain/order-status";

export const dynamic = "force-dynamic";

const ACTION_STATUSES = ["placed", "confirmed", "preparing", "ready"];

/**
 * Kitchen orders — offset paginated for the owner dashboard.
 * Params: ?page=&limit=&status=<status>|action (needs-action group).
 * Returns { orders, pagination } with the filtered total.
 */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["restaurant"]);
  const { page, limit, offset } = parseOffsetParams(req, { defaultLimit: 20, maxLimit: 100 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "";

  const where = ["r.owner_id = $1"];
  const params = [user.id];
  if (status === "action") {
    where.push(`o.status = ANY($${params.length + 1}::text[])`);
    params.push(ACTION_STATUSES);
  } else if (STATUS_LABEL[status]) {
    params.push(status);
    where.push(`o.status = $${params.length}`);
  }
  const whereSql = `WHERE ${where.join(" AND ")}`;

  const [countRes, pageRes] = await Promise.all([
    query(
      `SELECT count(*)::int AS n FROM orders o JOIN restaurants r ON r.id = o.restaurant_id ${whereSql}`,
      params
    ),
    query(
      `${ORDER_SELECT} ${whereSql} ORDER BY o.created_at DESC, o.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    ),
  ]);
  return ok({
    orders: pageRes.rows.map(shapeOrder),
    pagination: pageMeta(countRes.rows[0].n, page, limit),
  });
});
