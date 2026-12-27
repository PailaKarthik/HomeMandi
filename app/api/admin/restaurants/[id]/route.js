import { z } from "zod";
import { query } from "@/lib/server/db";
import { mapRestaurant } from "@/lib/server/catalog";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

const schema = z.object({ status: z.enum(["pending", "approved", "rejected", "suspended"]) });

export const PATCH = route(async (req, { params }) => {
  await requireRole(req, ["admin"]);
  const { id } = await params;
  const body = schema.parse(await readJson(req));
  const { rows } = await query(
    "UPDATE restaurants SET status = $2, updated_at = now() WHERE id = $1 RETURNING *",
    [id, body.status]
  );
  if (!rows[0]) throw new ApiError(404, "Restaurant not found.");
  return ok({ restaurant: mapRestaurant(rows[0]) });
});
