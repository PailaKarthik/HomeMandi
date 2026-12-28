import { query } from "@/lib/server/db";
import { ORDER_SELECT, shapeOrder } from "@/lib/server/orders";
import { route, ok, requireRole } from "@/lib/server/http";
import { parseOffsetParams, pageMeta } from "@/lib/server/pagination";
import { STATUS_LABEL } from "@/lib/domain/order-status";

export const dynamic = "force-dynamic";

/**
 * All orders — offset paginated for the admin panel.
 * Params: ?page=&limit=&status=<order status>. Returns the page slice
 * plus { pagination } with the FILTERED total.
 */
export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { page, limit, offset } = parseOffsetParams(req, { defaultLimit: 20, maxLimit: 100 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "";
  const where = STATUS_LABEL[status] ? ["o.status = $1"] : [];
  const params = STATUS_LABEL[status] ? [status] : [];

  const [countRes, pageRes] = await Promise.all([
    query(
      `SELECT count(*)::int AS n FROM orders o ${where.length ? `WHERE ${where[0]}` : ""}`,
      params
    ),
    query(
      `${ORDER_SELECT} ${where.length ? `WHERE ${where[0]}` : ""} ORDER BY o.created_at DESC, o.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    ),
  ]);
  return ok({
    orders: pageRes.rows.map(shapeOrder),
    pagination: pageMeta(countRes.rows[0].n, page, limit),
  });
});
