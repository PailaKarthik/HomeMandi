import { query } from "@/lib/server/db";
import { mapRestaurant, REVIEW_AGG_JOIN } from "@/lib/server/catalog";
import { route, ok } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city") || "";
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  let rows;
  if (q) {
    ({ rows } = await query(
      `SELECT restaurants.*, ra.review_avg, ra.review_count FROM restaurants ${REVIEW_AGG_JOIN}
        WHERE restaurants.status = 'approved'
          AND (lower(restaurants.name) LIKE $1 OR lower(restaurants.cuisine) LIKE $1 OR lower(restaurants.area) LIKE $1 OR lower(restaurants.city) LIKE $1)
        ORDER BY COALESCE(ra.review_avg, restaurants.rating) DESC, restaurants.reviews DESC`,
      [`%${q}%`]
    ));
  } else if (city) {
    ({ rows } = await query(
      `SELECT restaurants.*, ra.review_avg, ra.review_count FROM restaurants ${REVIEW_AGG_JOIN} WHERE restaurants.status = 'approved' AND restaurants.city = $1 ORDER BY COALESCE(ra.review_avg, restaurants.rating) DESC, restaurants.reviews DESC`,
      [city]
    ));
  } else {
    ({ rows } = await query(
      `SELECT restaurants.*, ra.review_avg, ra.review_count FROM restaurants ${REVIEW_AGG_JOIN} WHERE restaurants.status = 'approved' ORDER BY COALESCE(ra.review_avg, restaurants.rating) DESC, restaurants.reviews DESC`
    ));
  }
  return ok({ restaurants: rows.map(mapRestaurant) });
});
