import { query, withTransaction } from "@/lib/server/db";
import { canTransition } from "@/lib/domain/order-status";
import { route, ok, requireRole, ApiError } from "@/lib/server/http";

export const POST = route(async (req, { params }) => {
  const user = await requireRole(req, ["customer", "admin"]);
  const { id } = await params;

  const updated = await withTransaction(async (client) => {
    const { rows } = await client.query("SELECT * FROM orders WHERE id = $1 FOR UPDATE", [id]);
    const order = rows[0];
    if (!order) throw new ApiError(404, "Order not found.");
    if (user.role === "customer" && order.customer_id !== user.id) {
      throw new ApiError(404, "Order not found.");
    }
    if (!canTransition(user.role, order.status, "cancelled")) {
      throw new ApiError(409, `This order (${order.status}) can no longer be cancelled.`);
    }
    const refunded = order.payment_status === "paid" ? "refunded" : order.payment_status;
    const { rows: updatedRows } = await client.query(
      "UPDATE orders SET status = 'cancelled', payment_status = $2, updated_at = now() WHERE id = $1 RETURNING *",
      [id, refunded]
    );
    await client.query(
      "UPDATE delivery_assignments SET status = 'cancelled' WHERE order_id = $1 AND status IN ('assigned')",
      [id]
    );
    return updatedRows[0];
  });

  return ok({ order: { id: updated.id, publicId: updated.public_id, status: updated.status, paymentStatus: updated.payment_status } });
});
