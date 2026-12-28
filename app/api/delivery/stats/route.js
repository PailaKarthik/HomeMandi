import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * Rider analytics from their own delivery assignments.
 * "Available" counts ready orders still waiting for any rider.
 */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["delivery"]);

  const [agg, available] = await Promise.all([
    query(
      `SELECT
         count(da.id)::int AS total,
         count(*) FILTER (WHERE da.status IN ('assigned','picked_up'))::int AS active,
         count(*) FILTER (WHERE da.status = 'delivered')::int AS delivered,
         count(*) FILTER (WHERE da.status = 'delivered' AND da.delivered_at >= date_trunc('day', now()))::int AS delivered_today,
         count(*) FILTER (WHERE da.status = 'delivered' AND da.delivered_at >= now() - interval '7 days')::int AS delivered_7d,
         count(*) FILTER (WHERE da.status = 'cancelled')::int AS cancelled,
         COALESCE(SUM(o.total) FILTER (WHERE da.status = 'delivered'), 0)::int AS delivered_value,
         COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (da.delivered_at - da.picked_at)) / 60.0)
           FILTER (WHERE da.delivered_at IS NOT NULL AND da.picked_at IS NOT NULL))::int, 0) AS avg_delivery_mins
       FROM delivery_assignments da
       JOIN orders o ON o.id = da.order_id
      WHERE da.rider_id = $1`,
      [user.id]
    ),
    query(
      `SELECT count(*)::int AS n FROM orders o
        WHERE o.status = 'ready'
          AND NOT EXISTS (SELECT 1 FROM delivery_assignments da WHERE da.order_id = o.id)`
    ),
  ]);

  const a = agg.rows[0];
  return ok({
    stats: {
      total: a.total,
      active: a.active,
      delivered: a.delivered,
      deliveredToday: a.delivered_today,
      delivered7d: a.delivered_7d,
      cancelled: a.cancelled,
      deliveredValue: a.delivered_value,
      avgDeliveryMins: a.avg_delivery_mins,
      available: available.rows[0].n,
    },
  });
});
