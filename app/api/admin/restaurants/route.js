import { z } from "zod";
import { query } from "@/lib/server/db";
import { mapRestaurant, uniqueRestaurantSlug } from "@/lib/server/catalog";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(60),
  area: z.string().trim().max(80).default(""),
  cuisine: z.string().trim().max(100).default(""),
  tagline: z.string().trim().max(300).default(""),
  image: z.string().trim().max(500).optional(),
  time: z.string().trim().max(30).default("30–40 min"),
  delivery: z.string().trim().max(60).default(""),
  minOrder: z.number().int().min(0).max(100000).default(199),
  status: z.enum(["approved", "pending"]).default("approved"),
  // Optional: link an existing restaurant-role account as the owner.
  ownerEmail: z.string().trim().toLowerCase().email().optional(),
});

function shape(row) {
  return { ...mapRestaurant(row), ownerEmail: row.owner_email || "", ownerName: row.owner_name || "" };
}

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(
    `SELECT r.*, u.email AS owner_email, u.name AS owner_name
       FROM restaurants r LEFT JOIN users u ON u.id = r.owner_id
      ORDER BY r.created_at DESC`
  );
  return ok({ restaurants: rows.map(shape) });
});

/** Admins can add a kitchen directly (live immediately, or pending review). */
export const POST = route(async (req) => {
  await requireRole(req, ["admin"]);
  const body = createSchema.parse(await readJson(req));

  let ownerId = null;
  let owner = null;
  if (body.ownerEmail) {
    const { rows: ownerRows } = await query("SELECT id, email, name FROM users WHERE email = $1", [body.ownerEmail]);
    if (!ownerRows[0]) {
      throw new ApiError(400, `No user found with email ${body.ownerEmail}. Register them as a restaurant owner first, or leave the owner blank.`);
    }
    owner = ownerRows[0];
    ownerId = owner.id;
  }

  const slug = await uniqueRestaurantSlug(body.name);
  const { rows } = await query(
    `INSERT INTO restaurants (owner_id, slug, name, city, area, cuisine, time_text, min_order, image, tagline, delivery, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     RETURNING *`,
    [
      ownerId, slug, body.name, body.city, body.area || "", body.cuisine || "",
      body.time, body.minOrder, body.image || "/images/placeholder-food.webp",
      body.tagline || "", body.delivery || "", body.status,
    ]
  );
  return ok({ restaurant: shape({ ...rows[0], owner_email: owner?.email, owner_name: owner?.name }) }, 201);
});
