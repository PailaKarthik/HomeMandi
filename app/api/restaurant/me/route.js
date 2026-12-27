import { query } from "@/lib/db";
import { mapRestaurant } from "@/lib/serverData";
import { route, ok, requireRole } from "@/lib/serverApi";

export const GET = route(async (req) => {
  const user = await requireRole(req, ["restaurant"]);
  const { rows } = await query(
    "SELECT * FROM restaurants WHERE owner_id = $1 ORDER BY created_at ASC",
    [user.id]
  );
  return ok({ restaurants: rows.map(mapRestaurant) });
});
