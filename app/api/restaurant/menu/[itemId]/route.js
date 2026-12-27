import { z } from "zod";
import { query } from "@/lib/server/db";
import { mapDish } from "@/lib/server/catalog";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  price: z.number().int().min(0).max(100000).optional(),
  image: z.string().trim().max(500).optional(),
  veg: z.boolean().optional(),
  tag: z.string().trim().max(40).optional(),
  serves: z.string().trim().max(40).optional(),
  time: z.string().trim().max(30).optional(),
  isActive: z.boolean().optional(),
});

async function ownedItem(userId, itemId) {
  const { rows } = await query(
    `SELECT m.* FROM menu_items m JOIN restaurants r ON r.id = m.restaurant_id
      WHERE m.id = $1 AND r.owner_id = $2`,
    [itemId, userId]
  );
  if (!rows[0]) throw new ApiError(404, "Menu item not found.");
  return rows[0];
}

export const PATCH = route(async (req, { params }) => {
  const user = await requireRole(req, ["restaurant"]);
  const { itemId } = await params;
  const body = patchSchema.parse(await readJson(req));
  await ownedItem(user.id, itemId);

  const cols = {
    name: "name", description: "description", price: "price", image: "image",
    veg: "veg", tag: "tag", serves: "serves", time: "time_text", isActive: "is_active",
  };
  const sets = [];
  const values = [];
  for (const [key, col] of Object.entries(cols)) {
    if (body[key] !== undefined) {
      values.push(body[key]);
      sets.push(`${col} = $${values.length}`);
    }
  }
  if (!sets.length) throw new ApiError(400, "Nothing to update.");
  values.push(itemId);
  const { rows } = await query(
    `UPDATE menu_items SET ${sets.join(", ")}, updated_at = now() WHERE id = $${values.length} RETURNING *`,
    values
  );
  return ok({ item: mapDish(rows[0]) });
});

export const DELETE = route(async (req, { params }) => {
  const user = await requireRole(req, ["restaurant"]);
  const { itemId } = await params;
  await ownedItem(user.id, itemId);
  const { rows } = await query(
    "UPDATE menu_items SET is_active = false, updated_at = now() WHERE id = $1 RETURNING *",
    [itemId]
  );
  return ok({ item: mapDish(rows[0]) });
});
