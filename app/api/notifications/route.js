import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

function shape(n) {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    orderId: n.order_id,
    isRead: n.is_read,
    createdAt: n.created_at,
  };
}

export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer", "restaurant", "delivery", "admin"]);
  const { rows } = await query(
    "SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50",
    [user.id]
  );
  return ok({
    notifications: rows.map(shape),
    unread: rows.filter((n) => !n.is_read).length,
  });
});
