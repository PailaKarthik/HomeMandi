import { query } from "@/lib/server/db";
import { ORDER_SELECT, shapeOrder } from "@/lib/server/orders";
import { route, ok, requireAuth, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req, { params }) => {
  const user = await requireAuth(req);
  const { id } = await params;
  const { rows } = await query(
    `${ORDER_SELECT} WHERE o.id::text = $1 OR o.public_id = $1`,
    [id]
  );
  const row = rows[0];
  if (!row) throw new ApiError(404, "Order not found.");

  const involved =
    user.role === "admin" ||
    row.customer_id === user.id ||
    row.rider_id === user.id;
  // Restaurant owners: check ownership of the order's restaurant.
  let allowed = involved;
  if (!allowed && user.role === "restaurant") {
    const { rows: ownerRows } = await query("SELECT owner_id FROM restaurants WHERE id = $1", [row.restaurant_id]);
    allowed = ownerRows[0]?.owner_id === user.id;
  }
  if (!allowed) throw new ApiError(404, "Order not found.");
  return ok({ order: shapeOrder(row) });
});
