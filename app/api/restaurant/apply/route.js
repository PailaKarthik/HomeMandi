import { z } from "zod";
import { query } from "@/lib/server/db";
import { mapRestaurant, uniqueRestaurantSlug } from "@/lib/server/catalog";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(60),
  area: z.string().trim().max(80).default(""),
  cuisine: z.string().trim().max(100).default(""),
  tagline: z.string().trim().max(300).default(""),
  image: z.string().trim().max(500).optional(),
  time: z.string().trim().max(30).default("30–40 min"),
  minOrder: z.number().int().min(0).max(100000).default(199),
});

export const POST = route(async (req) => {
  const user = await requireRole(req, ["restaurant"]);
  const body = schema.parse(await readJson(req));

  const slug = await uniqueRestaurantSlug(body.name);

  const { rows } = await query(
    `INSERT INTO restaurants (owner_id, slug, name, city, area, cuisine, time_text, min_order, image, tagline, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending')
     RETURNING *`,
    [user.id, slug, body.name, body.city, body.area || "", body.cuisine || "", body.time, body.minOrder, body.image || "/images/placeholder-food.webp", body.tagline || ""]
  );
  if (!rows[0]) throw new ApiError(409, "Could not create the restaurant application. Please retry.");
  return ok({ restaurant: mapRestaurant(rows[0]) }, 201);
});
