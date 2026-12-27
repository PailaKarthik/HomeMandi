import { query } from "@/lib/server/db";
import { mapRestaurant } from "@/lib/server/catalog";
import { route, ok, requireRole } from "@/lib/server/http";

export const GET = route(async (req) => {
  const user = await requireRole(req, ["restaurant"]);
  const { rows } = await query(
    "SELECT * FROM restaurants WHERE owner_id = $1 ORDER BY created_at ASC",
    [user.id]
  );
  return ok({ restaurants: rows.map(mapRestaurant) });
});
