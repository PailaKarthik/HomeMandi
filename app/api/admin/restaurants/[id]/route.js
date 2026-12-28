import { z } from "zod";
import { query } from "@/lib/server/db";
import { mapRestaurant, mapDish } from "@/lib/server/catalog";
import { ORDER_SELECT, shapeOrder } from "@/lib/server/orders";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const schema = z.object({ status: z.enum(["pending", "approved", "rejected", "suspended"]) });

/**
 * One restaurant's full picture for the admin: owner, order/revenue
 * analytics, status breakdown, recent orders, best-selling dishes,
 * menu and latest reviews.
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const GET = route(async (req, { params }) => {
  await requireRole(req, ["admin"]);
  const { id } = await params;
  if (!UUID_RE.test(id)) throw new ApiError(404, "Restaurant not found.");

  const { rows: restRows } = await query(
    `SELECT r.*, u.name AS owner_name, u.email AS owner_email, u.phone AS owner_phone,
            u.role AS owner_role, u.created_at AS owner_since,
            ra.review_avg, ra.review_count
       FROM restaurants r
       LEFT JOIN users u ON u.id = r.owner_id
       LEFT JOIN (
         SELECT restaurant_id, avg(rating)::float AS review_avg, count(*)::int AS review_count
           FROM reviews GROUP BY restaurant_id
       ) ra ON ra.restaurant_id = r.id
      WHERE r.id = $1`,
    [id]
  );
  const row = restRows[0];
  if (!row) throw new ApiError(404, "Restaurant not found.");

  const [agg, byStatus, recent, topDishes, menu, reviews] = await Promise.all([
    query(
      `SELECT
         count(*)::int AS total_orders,
         count(*) FILTER (WHERE created_at >= date_trunc('day', now()))::int AS orders_today,
         COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled'), 0)::int AS revenue,
         COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled' AND created_at >= date_trunc('day', now())), 0)::int AS revenue_today,
         COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled' AND created_at >= now() - interval '7 days'), 0)::int AS revenue_7d,
         COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled' AND created_at >= now() - interval '30 days'), 0)::int AS revenue_30d,
         count(*) FILTER (WHERE status = 'delivered')::int AS delivered,
         count(*) FILTER (WHERE status = 'cancelled')::int AS cancelled,
         count(*) FILTER (WHERE status <> 'cancelled')::int AS billable
       FROM orders WHERE restaurant_id = $1`,
      [id]
    ),
    query("SELECT status, count(*)::int AS n FROM orders WHERE restaurant_id = $1 GROUP BY status", [id]),
    query(`${ORDER_SELECT} WHERE o.restaurant_id = $1 ORDER BY o.created_at DESC LIMIT 10`, [id]),
    query(
      `SELECT oi.name, COALESCE(SUM(oi.qty), 0)::int AS qty, COALESCE(SUM(oi.line_total), 0)::int AS revenue
         FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE o.restaurant_id = $1 AND o.status <> 'cancelled'
        GROUP BY oi.name ORDER BY qty DESC, revenue DESC LIMIT 10`,
      [id]
    ),
    query("SELECT * FROM menu_items WHERE restaurant_id = $1 ORDER BY sort_order, name", [id]),
    query(
      `SELECT rev.rating, rev.body, rev.verified_purchase, rev.created_at, u.name AS reviewer_name
         FROM reviews rev JOIN users u ON u.id = rev.user_id
        WHERE rev.restaurant_id = $1 ORDER BY rev.created_at DESC LIMIT 5`,
      [id]
    ),
  ]);

  const a = agg.rows[0];
  return ok({
    restaurant: {
      ...mapRestaurant(row),
      ownerName: row.owner_name || "",
      ownerEmail: row.owner_email || "",
      ownerPhone: row.owner_phone || "",
      ownerRole: row.owner_role || "",
      ownerSince: row.owner_since || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
    analytics: {
      totalOrders: a.total_orders,
      ordersToday: a.orders_today,
      revenue: a.revenue,
      revenueToday: a.revenue_today,
      revenue7d: a.revenue_7d,
      revenue30d: a.revenue_30d,
      delivered: a.delivered,
      cancelled: a.cancelled,
      avgOrderValue: a.billable > 0 ? Math.round(a.revenue / a.billable) : 0,
    },
    ordersByStatus: Object.fromEntries(byStatus.rows.map((r) => [r.status, r.n])),
    recentOrders: recent.rows.map(shapeOrder),
    topDishes: topDishes.rows,
    menuItems: menu.rows.map(mapDish),
    reviews: reviews.rows.map((r) => ({
      rating: r.rating,
      body: r.body,
      verifiedPurchase: r.verified_purchase,
      createdAt: r.created_at,
      reviewerName: r.reviewer_name,
    })),
  });
});

export const PATCH = route(async (req, { params }) => {
  await requireRole(req, ["admin"]);
  const { id } = await params;
  if (!UUID_RE.test(id)) throw new ApiError(404, "Restaurant not found.");
  const body = schema.parse(await readJson(req));
  const { rows } = await query(
    "UPDATE restaurants SET status = $2, updated_at = now() WHERE id = $1 RETURNING *",
    [id, body.status]
  );
  if (!rows[0]) throw new ApiError(404, "Restaurant not found.");
  return ok({ restaurant: mapRestaurant(rows[0]) });
});
