import { withTransaction } from "@/lib/server/db";
import { route, ok, requireRole, ApiError } from "@/lib/server/http";
import { notifyUsers } from "@/lib/server/notify";

/**
 * Atomically claim a ready order. The UNIQUE(order_id) constraint plus
 * ON CONFLICT DO NOTHING makes double-accept races safe: exactly one
 * rider wins, everyone else gets 409.
 */
export const POST = route(async (req, { params }) => {
  const user = await requireRole(req, ["delivery"]);
  const { id } = await params;

  const result = await withTransaction(async (client) => {
    const { rows } = await client.query("SELECT * FROM orders WHERE id = $1 FOR UPDATE", [id]);
    const order = rows[0];
    if (!order) throw new ApiError(404, "Order not found.");
    if (order.status !== "ready") {
      throw new ApiError(409, `Order is not ready for pickup (current status: ${order.status}).`);
    }
    const { rows: inserted } = await client.query(
      `INSERT INTO delivery_assignments (order_id, rider_id, status)
       VALUES ($1,$2,'assigned')
       ON CONFLICT (order_id) DO NOTHING
       RETURNING id, status`,
      [id, user.id]
    );
    if (!inserted[0]) throw new ApiError(409, "Another rider already took this order.");
    return { assignment: inserted[0], customerId: order.customer_id, publicId: order.public_id };
  });

  await notifyUsers([result.customerId], {
    type: "order_assigned",
    title: `Rider assigned to ${result.publicId}`,
    body: `${user.name} will pick up your food shortly.`,
    orderId: id,
  });

  return ok({ assignment: result.assignment }, 201);
});
