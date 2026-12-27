import { query } from "@/lib/server/db";
import { mapDish } from "@/lib/server/catalog";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * "Recommendations": dishes picked from this customer's own order history.
 *
 * One optimized query (single DB round-trip):
 *  - builds the customer's affinities from past non-cancelled orders —
 *    restaurants they order from often, and dish tags they buy often
 *  - scores every live dish: restaurant affinity ×3 + tag affinity ×2,
 *    then global popularity, then rating
 *  - excludes dishes already bought; returns [] until the customer has
 *    at least one order (the home section hides itself then)
 */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer"]);

  const { rows } = await query(
    `WITH hist AS (
       SELECT oi.menu_item_id, o.restaurant_id, count(*)::int AS times
         FROM orders o
         JOIN order_items oi ON oi.order_id = o.id
        WHERE o.customer_id = $1 AND o.status <> 'cancelled'
        GROUP BY oi.menu_item_id, o.restaurant_id
     ),
     rest_affinity AS (
       SELECT restaurant_id, sum(times)::int AS score FROM hist GROUP BY restaurant_id
     ),
     tag_affinity AS (
       SELECT m.tag AS tag, count(*)::int AS score
         FROM hist h
         JOIN menu_items m ON m.id = h.menu_item_id
        WHERE m.tag IS NOT NULL AND m.tag <> ''
        GROUP BY m.tag
     ),
     popular AS (
       SELECT menu_item_id, count(*)::int AS n FROM order_items GROUP BY menu_item_id
     )
     SELECT m.*, r.name AS restaurant_name, r.slug AS restaurant_slug, r.city AS restaurant_city,
            COALESCE(p.n, 0) AS order_count
       FROM menu_items m
       JOIN restaurants r ON r.id = m.restaurant_id
       LEFT JOIN rest_affinity ra ON ra.restaurant_id = m.restaurant_id
       LEFT JOIN tag_affinity ta ON ta.tag = m.tag
       LEFT JOIN popular p ON p.menu_item_id = m.id
      WHERE r.status = 'approved' AND m.is_active = true
        AND EXISTS (SELECT 1 FROM hist)
        AND NOT EXISTS (SELECT 1 FROM hist h WHERE h.menu_item_id = m.id)
      ORDER BY (COALESCE(ra.score, 0) * 3 + COALESCE(ta.score, 0) * 2) DESC,
               COALESCE(p.n, 0) DESC, m.rating DESC
      LIMIT 10`,
    [user.id]
  );
  return ok({ recommendations: rows.map(mapDish) });
});
