import { query } from "@/lib/server/db";
import { mapDish } from "@/lib/server/catalog";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * "Picked for you": dishes from kitchens/tags in the customer's recent
 * delivered orders, excluding what they already bought. Empty until
 * the customer has a completed delivery — the UI hides the section.
 */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer"]);

  const { rows: bought } = await query(
    `SELECT oi.menu_item_id, oi.name, m.tag, o.restaurant_id
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       LEFT JOIN menu_items m ON m.id = oi.menu_item_id
      WHERE o.customer_id = $1 AND o.status = 'delivered'
      ORDER BY o.created_at DESC
      LIMIT 50`,
    [user.id]
  );
  if (bought.length === 0) return ok({ recommendations: [] });

  const boughtIds = [...new Set(bought.map((b) => b.menu_item_id).filter(Boolean))];
  const restaurantIds = [...new Set(bought.map((b) => b.restaurant_id))];
  const tags = [...new Set(bought.map((b) => b.tag).filter(Boolean))];

  const { rows } = await query(
    `SELECT m.*, r.name AS restaurant_name, r.slug AS restaurant_slug, 0 AS order_count
       FROM menu_items m
       JOIN restaurants r ON r.id = m.restaurant_id
      WHERE r.status = 'approved' AND m.is_active = true
        AND NOT (m.id = ANY($1::uuid[]))
        AND (m.restaurant_id = ANY($2::uuid[]) OR m.tag = ANY($3::text[]))
      ORDER BY m.rating DESC
      LIMIT 8`,
    [boughtIds, restaurantIds, tags]
  );
  return ok({ recommendations: rows.map(mapDish) });
});
