import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const schema = z.object({
  restaurantName: z.string().trim().min(2, "Please enter your restaurant name").max(80),
  ownerName: z.string().trim().min(2, "Please enter the owner name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  phone: z.string().trim().min(10, "Phone needs at least 10 digits").max(20),
  city: z.string().trim().min(2, "Please enter your city").max(60),
  area: z.string().trim().max(80).default(""),
  cuisine: z.string().trim().max(80).default(""),
  message: z.string().trim().max(500).default(""),
});

function shape(a) {
  if (!a) return null;
  return {
    id: a.id,
    restaurantName: a.restaurant_name,
    ownerName: a.owner_name,
    email: a.email,
    phone: a.phone,
    city: a.city,
    area: a.area || "",
    cuisine: a.cuisine || "",
    message: a.message || "",
    status: a.status,
    restaurantId: a.restaurant_id || null,
    restaurantSlug: a.restaurant_slug || null,
    createdAt: a.created_at,
    decidedAt: a.decided_at || null,
  };
}

export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer", "restaurant"]);
  const { rows } = await query(
    `SELECT a.*, r.slug AS restaurant_slug
       FROM partner_applications a
       LEFT JOIN restaurants r ON r.id = a.restaurant_id
      WHERE a.user_id = $1 ORDER BY a.created_at DESC LIMIT 1`,
    [user.id]
  );
  return ok({ application: rows[0] ? shape(rows[0]) : null });
});

export const POST = route(async (req) => {
  const user = await requireRole(req, ["customer", "restaurant"]);
  const body = schema.parse(await readJson(req));

  const { rows: existing } = await query(
    "SELECT status FROM partner_applications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1",
    [user.id]
  );
  const latest = existing[0];
  if (latest && latest.status === "pending") {
    throw new ApiError(409, "Your application is already being reviewed. Please wait for our reply.");
  }
  if (latest && latest.status === "approved") {
    throw new ApiError(409, "Your restaurant is already approved. Open your dashboard to manage it.");
  }

  const { rows } = await query(
    `INSERT INTO partner_applications (user_id, restaurant_name, owner_name, email, phone, city, area, cuisine, message)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [user.id, body.restaurantName, body.ownerName, body.email, body.phone, body.city, body.area, body.cuisine, body.message]
  );
  return ok({ application: shape(rows[0]) }, 201);
});
