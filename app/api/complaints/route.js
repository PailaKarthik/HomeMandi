
import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireAuth, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const CATEGORIES = ["order", "delivery", "payment", "account", "food_quality", "other"];

const schema = z.object({
  category: z.enum(CATEGORIES).default("other"),
  message: z.string().trim().min(1, "Tell us what went wrong.").max(1000),
  orderId: z.string().uuid().nullable().optional(),
});

function shape(r) {
  return {
    id: r.id,
    category: r.category,
    message: r.message,
    orderId: r.order_id || null,
    status: r.status,
    adminNote: r.admin_note || "",
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** The signed-in user's own reports, newest first. */
export const GET = route(async (req) => {
  const user = await requireAuth(req);

  const { rows } = await query(
    `SELECT * FROM complaints
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 50`,
    [user.id]
  );

  return ok({ complaints: rows.map(shape) });
});

/** File a complaint. An optional order must belong to the signed-in customer. */
export const POST = route(async (req) => {
  const user = await requireAuth(req);
  const body = schema.parse(await readJson(req));

  const orderId = body.orderId || null;

  if (orderId) {
    const { rows: orderRows } = await query(
      `SELECT id
         FROM orders
        WHERE id = $1 AND customer_id = $2`,
      [orderId, user.id]
    );

    if (!orderRows[0]) {
      throw new ApiError(400, "That order was not found in your account.");
    }
  }

  const { rows } = await query(
    `INSERT INTO complaints (user_id, category, message, order_id)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [user.id, body.category, body.message, orderId]
  );

  return ok({ complaint: shape(rows[0]) }, 201);
});
