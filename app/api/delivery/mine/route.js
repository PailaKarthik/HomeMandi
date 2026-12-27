import { query } from "@/lib/db";
import { ORDER_SELECT, shapeOrder } from "../../orders/route";
import { route, ok, requireRole } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const user = await requireRole(req, ["delivery"]);
  const { rows } = await query(
    `${ORDER_SELECT}
      WHERE da.rider_id = $1
      ORDER BY o.created_at DESC LIMIT 100`,
    [user.id]
  );
  return ok({ orders: rows.map(shapeOrder) });
});
