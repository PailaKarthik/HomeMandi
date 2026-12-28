import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * Owner analytics for their own kitchen(s), computed live from orders.
 * Revenue excludes cancelled orders. Returns zeros when the owner has
 * no restaurant/orders yet — the dashboard renders empty states.
 */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["restaurant"]);

  const [agg, byStatus, topDishes] = await Promise.all([
    query(
      `SELECT
         count(o.id)::int AS total_orders,
         count(*) FILTER (WHERE o.created_at >= date_trunc('day', now()))::int AS orders_today,
         COALESCE(SUM(o.total) FILTER (WHERE o.status <> 'cancelled'), 0)::int AS revenue,
         COALESCE(SUM(o.total) FILTER (WHERE o.status <> 'cancelled' AND o.created_at >= date_trunc('day', now())), 0)::int AS revenue_today,
         COALESCE(SUM(o.total) FILTER (WHERE o.status <> 'cancelled' AND o.created_at >= now() - interval '7 days'), 0)::int AS revenue_7d,
         count(*) FILTER (WHERE o.status = 'delivered')::int AS delivered,
         count(*) FILTER (WHERE o.status = 'cancelled')::int AS cancelled,
         count(*) FILTER (WHERE o.status IN ('placed','confirmed','preparing','ready'))::int AS needs_action,
         count(*) FILTER (WHERE o.status <> 'cancelled')::int AS billable
       FROM restaurants r
       LEFT JOIN orders o ON o.restaurant_id = r.id
       WHERE r.owner_id = $1`,
      [user.id]
    ),
    query(
      `SELECT o.status, count(*)::int AS n
         FROM orders o JOIN restaurants r ON r.id = o.restaurant_id
        WHERE r.owner_id = $1 GROUP BY o.status`,
      [user.id]
    ),
    query(
      `SELECT oi.name, COALESCE(SUM(oi.qty), 0)::int AS qty, COALESCE(SUM(oi.line_total), 0)::int AS revenue
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         JOIN restaurants r ON r.id = o.restaurant_id
        WHERE r.owner_id = $1 AND o.status <> 'cancelled'
        GROUP BY oi.name ORDER BY qty DESC, revenue DESC LIMIT 5`,
      [user.id]
    ),
  ]);

  const a = agg.rows[0];
  const { rows: soldRows } = await query(
    `SELECT COALESCE(SUM(oi.qty), 0)::int AS n
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN restaurants r ON r.id = o.restaurant_id
      WHERE r.owner_id = $1 AND o.status <> 'cancelled'`,
    [user.id]
  );
  return ok({
    stats: {
      totalOrders: a.total_orders,
      ordersToday: a.orders_today,
      revenue: a.revenue,
      revenueToday: a.revenue_today,
      revenue7d: a.revenue_7d,
      delivered: a.delivered,
      cancelled: a.cancelled,
      needsAction: a.needs_action,
      avgOrderValue: a.billable > 0 ? Math.round(a.revenue / a.billable) : 0,
      itemsSold: soldRows[0].n,
    },
    ordersByStatus: Object.fromEntries(byStatus.rows.map((r) => [r.status, r.n])),
    topDishes: topDishes.rows,
  });
});
