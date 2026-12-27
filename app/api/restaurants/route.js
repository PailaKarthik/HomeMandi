import { query } from "@/lib/server/db";
import { mapRestaurant } from "@/lib/server/catalog";
import { route, ok } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city") || "";
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  let rows;
  if (q) {
    ({ rows } = await query(
      `SELECT * FROM restaurants
        WHERE status = 'approved'
          AND (lower(name) LIKE $1 OR lower(cuisine) LIKE $1 OR lower(area) LIKE $1 OR lower(city) LIKE $1)
        ORDER BY rating DESC, reviews DESC`,
      [`%${q}%`]
    ));
  } else if (city) {
    ({ rows } = await query(
      "SELECT * FROM restaurants WHERE status = 'approved' AND city = $1 ORDER BY rating DESC, reviews DESC",
      [city]
    ));
  } else {
    ({ rows } = await query(
      "SELECT * FROM restaurants WHERE status = 'approved' ORDER BY rating DESC, reviews DESC"
    ));
  }
  return ok({ restaurants: rows.map(mapRestaurant) });
});
