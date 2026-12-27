import { query } from "@/lib/server/db";
import { mapDish } from "@/lib/server/catalog";
import { route, ok } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * Live search suggestions for the navbar: matching dishes from approved
 * kitchens, most-ordered/highest-rated first. Queries under 2 chars
 * return nothing (the client debounces + aborts stale calls on top).
 */
export const GET = route(async (req) => {
  const q = (new URL(req.url).searchParams.get("q") || "").trim();
  if (q.length < 2) return ok({ results: [] });

  // Escape LIKE wildcards so "%" / "_" cannot widen the search.
  const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const { rows } = await query(
    `SELECT m.*, r.name AS restaurant_name, r.slug AS restaurant_slug,
            COALESCE(oc.n, 0)::int AS order_count
       FROM menu_items m
       JOIN restaurants r ON r.id = m.restaurant_id
       LEFT JOIN (SELECT menu_item_id, count(*)::int AS n FROM order_items GROUP BY menu_item_id) oc
         ON oc.menu_item_id = m.id
      WHERE r.status = 'approved' AND m.is_active = true
        AND (m.name ILIKE $1 OR m.description ILIKE $1 OR r.name ILIKE $1 OR r.cuisine ILIKE $1 OR m.tag ILIKE $1)
      ORDER BY oc.n DESC NULLS LAST, m.rating DESC
      LIMIT 6`,
    [pattern]
  );
  return ok({ results: rows.map(mapDish) });
});
