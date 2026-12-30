import { z } from "zod";
import { query, withTransaction } from "@/lib/server/db";
import { ORDER_SELECT, shapeOrder } from "@/lib/server/orders";
import { canTransition, STATUS_LABEL } from "@/lib/domain/order-status";
import { recordEarnings } from "@/lib/server/earnings";
import { notifyUsers } from "@/lib/server/notify";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

const schema = z.object({ status: z.enum(["picked_up", "delivered"]) });

export const PATCH = route(async (req, { params }) => {
  const user = await requireRole(req, ["delivery"]);
  const { id } = await params;
  const body = schema.parse(await readJson(req));

  const info = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT o.*, da.id AS assignment_id, da.rider_id, da.status AS assignment_status
         FROM orders o JOIN delivery_assignments da ON da.order_id = o.id
        WHERE o.id = $1 FOR UPDATE OF o`,
      [id]
    );
    const order = rows[0];
    if (!order || order.rider_id !== user.id) throw new ApiError(404, "Delivery not found.");
    if (!canTransition("delivery", order.status, body.status)) {
      throw new ApiError(409, `Order cannot move from ${order.status} to ${body.status}.`);
    }
    if (body.status === "picked_up") {
      await client.query("UPDATE delivery_assignments SET status='picked_up', picked_at=now() WHERE id=$1", [order.assignment_id]);
      await client.query("UPDATE orders SET status='picked_up', updated_at=now() WHERE id=$1", [id]);
    } else {
      // Delivered: COD cash is collected at the door -> mark paid.
      const paymentStatus = order.payment_method === "cod" ? "paid" : order.payment_status;
      await client.query("UPDATE delivery_assignments SET status='delivered', delivered_at=now() WHERE id=$1", [order.assignment_id]);
      await client.query(
        "UPDATE orders SET status='delivered', payment_status=$2, updated_at=now() WHERE id=$1",
        [id, paymentStatus]
      );
      await recordEarnings(client, order);
    }
    return { customerId: order.customer_id, publicId: order.public_id };
  });

  await notifyUsers([info.customerId], {
    type: `order_${body.status}`,
    title: `Order ${info.publicId}: ${STATUS_LABEL[body.status]}`,
    body:
      body.status === "picked_up"
        ? "Your rider picked up the food and is on the way."
        : "Delivered. Enjoy your meal — you can now review the kitchen.",
    orderId: id,
  });

  const { rows } = await query(`${ORDER_SELECT} WHERE o.id = $1`, [id]);
  return ok({ order: shapeOrder(rows[0]) });
});
