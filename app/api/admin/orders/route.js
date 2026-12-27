import { query } from "@/lib/db";
import { ORDER_SELECT, shapeOrder } from "../../orders/route";
import { route, ok, requireRole } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(`${ORDER_SELECT} ORDER BY o.created_at DESC LIMIT 100`);
  return ok({ orders: rows.map(shapeOrder) });
});
