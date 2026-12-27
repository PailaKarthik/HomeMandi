import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const [users, restaurants, orders, revenue] = await Promise.all([
    query("SELECT role, count(*)::int AS n FROM users GROUP BY role"),
    query("SELECT status, count(*)::int AS n FROM restaurants GROUP BY status"),
    query("SELECT status, count(*)::int AS n FROM orders GROUP BY status"),
    query(
      `SELECT
         COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled'),0)::int AS gross,
         COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled' AND created_at >= date_trunc('day', now())),0)::int AS today,
         COALESCE(SUM(subtotal) FILTER (WHERE status = 'delivered'),0)::int AS delivered_revenue
       FROM orders`
    ),
  ]);
  const byKey = (rows, key) => Object.fromEntries(rows.map((r) => [r[key], r.n]));
  return ok({
    usersByRole: byKey(users.rows, "role"),
    restaurantsByStatus: byKey(restaurants.rows, "status"),
    ordersByStatus: byKey(orders.rows, "status"),
    revenue: revenue.rows[0],
  });
});
