import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

const schema = z.object({
  isActive: z.boolean().optional(),
  title: z.string().trim().max(120).optional(),
});

export const PATCH = route(async (req, { params }) => {
  await requireRole(req, ["admin"]);
  const { id } = await params;
  const body = schema.parse(await readJson(req));
  const sets = [];
  const values = [];
  if (body.isActive !== undefined) { values.push(body.isActive); sets.push(`is_active = $${values.length}`); }
  if (body.title !== undefined) { values.push(body.title); sets.push(`title = $${values.length}`); }
  if (!sets.length) throw new ApiError(400, "Nothing to update.");
  values.push(id);
  const { rows } = await query(
    `UPDATE coupons SET ${sets.join(", ")} WHERE id = $${values.length} RETURNING *`,
    values
  );
  if (!rows[0]) throw new ApiError(404, "Coupon not found.");
  const c = rows[0];
  return ok({
    coupon: {
      id: c.id, code: c.code, title: c.title, discountType: c.discount_type,
      discountValue: c.discount_value, minOrder: c.min_order, maxDiscount: c.max_discount,
      isActive: c.is_active, expiresAt: c.expires_at, usageLimit: c.usage_limit, usedCount: c.used_count,
    },
  });
});
