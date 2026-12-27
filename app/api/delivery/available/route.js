import { query } from "@/lib/db";
import { ORDER_SELECT, shapeOrder } from "../../orders/route";
import { route, ok, requireRole } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

/** Ready orders with no rider yet — the delivery pool. */
export const GET = route(async (req) => {
  await requireRole(req, ["delivery"]);
  const { rows } = await query(
    `${ORDER_SELECT}
      WHERE o.status = 'ready'
        AND NOT EXISTS (SELECT 1 FROM delivery_assignments da WHERE da.order_id = o.id)
      ORDER BY o.created_at ASC
      LIMIT 50`
  );
  return ok({ orders: rows.map(shapeOrder) });
});
