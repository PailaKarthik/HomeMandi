import { query } from "@/lib/server/db";
import { mapDish, DISH_WITH_RATINGS_SELECT } from "@/lib/server/catalog";
import { route, ok } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const LIVE_RATING = "COALESCE(dra.dra_avg, ra2.review_avg, m.rating)";
const SORTS = {
  recommended: `${LIVE_RATING} DESC, r.reviews DESC`,
  rating: `${LIVE_RATING} DESC`,
  price_low: "m.price ASC",
  price_high: "m.price DESC",
};

export const GET = route(async (req) => {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const veg = searchParams.get("veg") === "true";
  const maxPrice = Number(searchParams.get("maxPrice") || 0) || 0;
  const sort = SORTS[searchParams.get("sort")] || SORTS.recommended;

  const where = ["r.status = 'approved'", "m.is_active = true"];
  const params = [];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(lower(m.name) LIKE $${params.length} OR lower(m.description) LIKE $${params.length} OR lower(m.tag) LIKE $${params.length})`);
  }
  if (veg) where.push("m.veg = true");
  if (maxPrice > 0) {
    params.push(maxPrice);
    where.push(`m.price < $${params.length}`);
  }

  const { rows } = await query(
    `${DISH_WITH_RATINGS_SELECT}
      WHERE ${where.join(" AND ")}
      ORDER BY ${sort}
      LIMIT 200`,
    params
  );
  return ok({ dishes: rows.map(mapDish) });
});
