import { z } from "zod";
import { query, withTransaction } from "@/lib/server/db";
import { ORDER_SELECT, shapeOrder } from "@/lib/server/orders";
import { canTransition, STATUS_LABEL } from "@/lib/domain/order-status";
import { notifyUsers, notifyRole } from "@/lib/server/notify";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

const schema = z.object({ status: z.enum(["confirmed", "preparing", "ready", "cancelled"]) });

export const PATCH = route(async (req, { params }) => {
  // Kitchen pipeline: the owning restaurant, or an admin acting on its behalf
  // (covers ownerless kitchens and owners who are unavailable/blocked).
  const user = await requireRole(req, ["restaurant", "admin"]);
  const { id } = await params;
  const body = schema.parse(await readJson(req));

  const updated = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT o.*, r.owner_id AS restaurant_owner
         FROM orders o JOIN restaurants r ON r.id = o.restaurant_id
        WHERE o.id = $1 FOR UPDATE OF o`,
      [id]
    );
    const order = rows[0];
    if (!order || (user.role === "restaurant" && order.restaurant_owner !== user.id)) {
      throw new ApiError(404, "Order not found.");
    }
    if (!canTransition(user.role, order.status, body.status)) {
      throw new ApiError(409, `Order cannot move from ${order.status} to ${body.status}.`);
    }
    const refunded =
      body.status === "cancelled" && order.payment_status === "paid" ? "refunded" : order.payment_status;
    const { rows: updatedRows } = await client.query(
      "UPDATE orders SET status = $2, payment_status = $3, updated_at = now() WHERE id = $1 RETURNING id",
      [id, body.status, refunded]
    );
    if (body.status === "cancelled") {
      await client.query("UPDATE delivery_assignments SET status='cancelled' WHERE order_id=$1 AND status='assigned'", [id]);
    }
    return {
      ...updatedRows[0],
      customerId: order.customer_id,
      publicId: order.public_id,
      status: body.status,
    };
  });

  await notifyUsers([updated.customerId], {
    type: `order_${updated.status}`,
    title: `Order ${updated.publicId}: ${STATUS_LABEL[updated.status]}`,
    body:
      updated.status === "ready"
        ? "Your food is ready — a rider is being assigned."
        : updated.status === "cancelled"
          ? "The kitchen cancelled this order."
          : "The kitchen is on it.",
    orderId: id,
  });
  if (updated.status === "ready") {
    await notifyRole("delivery", {
      type: "order_ready",
      title: `Pickup ready: ${updated.publicId}`,
      body: "A fresh order is waiting at the kitchen counter.",
      orderId: id,
    });
  }

  const { rows } = await query(`${ORDER_SELECT} WHERE o.id = $1`, [updated.id]);
  return ok({ order: shapeOrder(rows[0]) });
});
