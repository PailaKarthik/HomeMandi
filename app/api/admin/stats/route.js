import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const [users, restaurants, orders, revenue, topRestaurants, pendingApps, pendingDelivery, openComplaints] = await Promise.all([
    query("SELECT role, count(*)::int AS n FROM users GROUP BY role"),
    query("SELECT status, count(*)::int AS n FROM restaurants GROUP BY status"),
    query("SELECT status, count(*)::int AS n FROM orders GROUP BY status"),
    query(
      `SELECT
         COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled'),0)::int AS gross,
         COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled' AND created_at >= date_trunc('day', now())),0)::int AS today,
         COALESCE(SUM(subtotal) FILTER (WHERE status = 'delivered'),0)::int AS delivered_revenue,
         count(*) FILTER (WHERE status <> 'cancelled')::int AS billable_orders,
         count(*) FILTER (WHERE created_at >= date_trunc('day', now()))::int AS orders_today,
         count(*)::int AS total_orders
       FROM orders`
    ),
    query(
      `SELECT r.name, r.slug,
              count(o.id)::int AS orders,
              COALESCE(SUM(o.total) FILTER (WHERE o.status <> 'cancelled'),0)::int AS revenue
         FROM restaurants r
         LEFT JOIN orders o ON o.restaurant_id = r.id
        GROUP BY r.id, r.name, r.slug
        ORDER BY orders DESC, revenue DESC
        LIMIT 5`
    ),
    query("SELECT count(*)::int AS n FROM partner_applications WHERE status = 'pending'"),
    query("SELECT count(*)::int AS n FROM delivery_applications WHERE status = 'pending'"),
    query("SELECT count(*)::int AS n FROM complaints WHERE status = 'open'"),
  ]);
  const byKey = (rows, key) => Object.fromEntries(rows.map((r) => [r[key], r.n]));
  const rev = revenue.rows[0];
  return ok({
    usersByRole: byKey(users.rows, "role"),
    restaurantsByStatus: byKey(restaurants.rows, "status"),
    ordersByStatus: byKey(orders.rows, "status"),
    revenue: {
      gross: rev.gross,
      today: rev.today,
      deliveredRevenue: rev.delivered_revenue,
      avgOrderValue: rev.billable_orders > 0 ? Math.round(rev.gross / rev.billable_orders) : 0,
      ordersToday: rev.orders_today,
      totalOrders: rev.total_orders,
    },
    topRestaurants: topRestaurants.rows,
    pendingApplications: pendingApps.rows[0]?.n || 0,
    pendingDeliveryApplications: pendingDelivery.rows[0]?.n || 0,
    openComplaints: openComplaints.rows[0]?.n || 0,
  });
});
