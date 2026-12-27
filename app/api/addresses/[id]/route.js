import { z } from "zod";
import { query, withTransaction } from "@/lib/server/db";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";
import { mapAddress } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  label: z.enum(["Home", "Work", "Other"]).optional(),
  name: z.string().trim().min(2, "Please enter the full name").max(80).optional(),
  phone: z.string().trim().min(10, "Phone needs at least 10 digits").max(20).optional(),
  addressLine: z.string().trim().min(8, "Please enter a fuller address").max(300).optional(),
  landmark: z.string().trim().max(120).optional(),
  city: z.string().trim().min(2, "Please enter your city").max(60).optional(),
  pincode: z.string().trim().max(10).optional(),
  isDefault: z.boolean().optional(),
});

async function findOwn(client, id, userId) {
  const { rows } = await client.query("SELECT * FROM addresses WHERE id = $1 AND user_id = $2", [id, userId]);
  return rows[0] || null;
}

export const PATCH = route(async (req, { params }) => {
  const user = await requireRole(req, ["customer"]);
  const { id } = await params;
  const body = patchSchema.parse(await readJson(req));

  const saved = await withTransaction(async (client) => {
    const existing = await findOwn(client, id, user.id);
    if (!existing) throw new ApiError(404, "Address not found.");

    if (body.isDefault) {
      await client.query("UPDATE addresses SET is_default = false WHERE user_id = $1", [user.id]);
    }
    const next = {
      label: body.label ?? existing.label,
      name: body.name ?? existing.name,
      phone: body.phone ?? existing.phone,
      addressLine: body.addressLine ?? existing.address_line,
      landmark: body.landmark ?? existing.landmark,
      city: body.city ?? existing.city,
      pincode: body.pincode ?? existing.pincode,
      isDefault: body.isDefault ?? existing.is_default,
    };
    const { rows } = await client.query(
      `UPDATE addresses
          SET label = $2, name = $3, phone = $4, address_line = $5, landmark = $6,
              city = $7, pincode = $8, is_default = $9, updated_at = now()
        WHERE id = $1 RETURNING *`,
      [id, next.label, next.name, next.phone, next.addressLine, next.landmark, next.city, next.pincode, next.isDefault]
    );
    return rows[0];
  });

  return ok({ address: mapAddress(saved) });
});

export const DELETE = route(async (req, { params }) => {
  const user = await requireRole(req, ["customer"]);
  const { id } = await params;
  const deleted = await withTransaction(async (client) => {
    const existing = await findOwn(client, id, user.id);
    if (!existing) throw new ApiError(404, "Address not found.");
    await client.query("DELETE FROM addresses WHERE id = $1", [id]);
    // If the deleted address was the default, promote the oldest remaining one.
    if (existing.is_default) {
      await client.query(
        `UPDATE addresses SET is_default = true
          WHERE id = (SELECT id FROM addresses WHERE user_id = $1 ORDER BY created_at ASC LIMIT 1)`,
        [user.id]
      );
    }
    const { rows } = await client.query(
      "SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at ASC",
      [user.id]
    );
    return rows.map(mapAddress);
  });
  return ok({ addresses: deleted });
});
