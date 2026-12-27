import { query } from "@/lib/server/db";
import { ORDER_SELECT, shapeOrder } from "@/lib/server/orders";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const user = await requireRole(req, ["restaurant"]);
  const { rows } = await query(
    `${ORDER_SELECT}
      WHERE r.owner_id = $1
      ORDER BY o.created_at DESC LIMIT 100`,
    [user.id]
  );
  return ok({ orders: rows.map(shapeOrder) });
});
