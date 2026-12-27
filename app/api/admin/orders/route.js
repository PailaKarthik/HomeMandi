import { query } from "@/lib/server/db";
import { ORDER_SELECT, shapeOrder } from "@/lib/server/orders";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(`${ORDER_SELECT} ORDER BY o.created_at DESC LIMIT 100`);
  return ok({ orders: rows.map(shapeOrder) });
});
