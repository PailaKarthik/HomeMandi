import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  phone: z.string().trim().min(10, "Enter a valid phone number.").max(20),
  city: z.string().trim().min(2, "Enter your city.").max(60),
  vehicle: z.enum(["bike", "scooter", "bicycle", "other"]).default("bike"),
  note: z.string().trim().max(500).default(""),
});

function shape(r) {
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    city: r.city,
    vehicle: r.vehicle,
    note: r.note || "",
    status: r.status,
    createdAt: r.created_at,
    decidedAt: r.decided_at || null,
  };
}

/** The signed-in customer's own delivery application (or null). */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer", "delivery"]);
  const { rows } = await query("SELECT * FROM delivery_applications WHERE user_id = $1", [user.id]);
  return ok({ application: rows[0] ? shape(rows[0]) : null, role: user.role });
});

/**
 * Apply to become a delivery partner. One row per user: re-applying
 * after a rejection resets it to pending. Admin approval (in the admin
 * panel) upgrades the account role customer -> delivery.
 */
export const POST = route(async (req) => {
  const user = await requireRole(req, ["customer"]);
  const body = schema.parse(await readJson(req));
  const { rows } = await query(
    `INSERT INTO delivery_applications (user_id, name, phone, city, vehicle, note)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (user_id) DO UPDATE SET
       name = EXCLUDED.name, phone = EXCLUDED.phone, city = EXCLUDED.city,
       vehicle = EXCLUDED.vehicle, note = EXCLUDED.note,
       status = 'pending', decided_at = NULL
     RETURNING *`,
    [user.id, body.name, body.phone, body.city, body.vehicle, body.note]
  );
  if (!rows[0]) throw new ApiError(500, "Could not save your application. Please try again.");
  return ok({ application: shape(rows[0]) }, 201);
});
