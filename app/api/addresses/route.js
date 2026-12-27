import { z } from "zod";
import { query, withTransaction } from "@/lib/server/db";
import { route, ok, readJson, requireRole } from "@/lib/server/http";
import { mapAddress } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

const SELECT = "SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at ASC";

const addressSchema = z.object({
  label: z.enum(["Home", "Work", "Other"]).default("Home"),
  name: z.string().trim().min(2, "Please enter the full name").max(80),
  phone: z.string().trim().min(10, "Phone needs at least 10 digits").max(20),
  addressLine: z.string().trim().min(8, "Please enter a fuller address").max(300),
  landmark: z.string().trim().max(120).default(""),
  city: z.string().trim().min(2, "Please enter your city").max(60),
  pincode: z.string().trim().max(10).default(""),
  isDefault: z.boolean().optional(),
});

export const addressBodySchema = addressSchema;

export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer"]);
  const { rows } = await query(SELECT, [user.id]);
  return ok({ addresses: rows.map(mapAddress) });
});

export const POST = route(async (req) => {
  const user = await requireRole(req, ["customer"]);
  const body = addressSchema.parse(await readJson(req));

  const saved = await withTransaction(async (client) => {
    const { rows: existing } = await client.query("SELECT id FROM addresses WHERE user_id = $1", [user.id]);
    const makeDefault = !!body.isDefault || existing.length === 0;
    if (makeDefault) {
      await client.query("UPDATE addresses SET is_default = false WHERE user_id = $1", [user.id]);
    }
    const { rows } = await client.query(
      `INSERT INTO addresses (user_id, label, name, phone, address_line, landmark, city, pincode, is_default)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [user.id, body.label, body.name, body.phone, body.addressLine, body.landmark, body.city, body.pincode, makeDefault]
    );
    return rows[0];
  });

  return ok({ address: mapAddress(saved) }, 201);
});
