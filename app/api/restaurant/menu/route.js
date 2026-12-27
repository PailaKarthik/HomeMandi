import { z } from "zod";
import { query } from "@/lib/server/db";
import { mapDish } from "@/lib/server/catalog";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

async function myRestaurant(userId) {
  const { rows } = await query(
    "SELECT * FROM restaurants WHERE owner_id = $1 ORDER BY created_at ASC LIMIT 1",
    [userId]
  );
  if (!rows[0]) throw new ApiError(404, "No restaurant found for this account. Apply first from your dashboard.");
  return rows[0];
}

const itemSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).default(""),
  price: z.number().int().min(0).max(100000),
  image: z.string().trim().max(500).optional(),
  veg: z.boolean().default(false),
  tag: z.string().trim().max(40).default("Main"),
  serves: z.string().trim().max(40).default("Serves 1"),
  time: z.string().trim().max(30).default("30 min"),
});

export const GET = route(async (req) => {
  const user = await requireRole(req, ["restaurant"]);
  const restaurant = await myRestaurant(user.id);
  const { rows } = await query(
    "SELECT * FROM menu_items WHERE restaurant_id = $1 ORDER BY sort_order, name",
    [restaurant.id]
  );
  return ok({ restaurantId: restaurant.id, items: rows.map(mapDish) });
});

export const POST = route(async (req) => {
  const user = await requireRole(req, ["restaurant"]);
  const body = itemSchema.parse(await readJson(req));
  const restaurant = await myRestaurant(user.id);
  const { rows } = await query(
    `INSERT INTO menu_items (restaurant_id, name, description, price, image, veg, tag, serves, time_text)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [restaurant.id, body.name, body.description, body.price, body.image || "/images/placeholder-food.webp", body.veg, body.tag, body.serves, body.time]
  );
  return ok({ item: mapDish(rows[0]) }, 201);
});
