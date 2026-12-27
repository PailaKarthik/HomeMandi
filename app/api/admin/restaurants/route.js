import { query } from "@/lib/server/db";
import { mapRestaurant } from "@/lib/server/catalog";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(
    `SELECT r.*, u.email AS owner_email, u.name AS owner_name
       FROM restaurants r JOIN users u ON u.id = r.owner_id
      ORDER BY r.created_at DESC`
  );
  return ok({
    restaurants: rows.map((r) => ({ ...mapRestaurant(r), ownerEmail: r.owner_email, ownerName: r.owner_name })),
  });
});
