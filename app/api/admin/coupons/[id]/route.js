import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";
import { mapCoupon } from "@/lib/server/catalog";

const patchSchema = z
  .object({
    isActive: z.boolean().optional(),
    title: z.string().trim().max(120).optional(),
    discountType: z.enum(["percent", "flat"]).optional(),
    discountValue: z.number().int().min(1).max(100000).optional(),
    minOrder: z.number().int().min(0).optional(),
    maxDiscount: z.number().int().min(1).nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    usageLimit: z.number().int().min(1).nullable().optional(),
  })
  .refine((b) => Object.keys(b).length > 0, { message: "Nothing to update." });

const FIELD_COLUMNS = {
  isActive: "is_active",
  title: "title",
  discountType: "discount_type",
  discountValue: "discount_value",
  minOrder: "min_order",
  maxDiscount: "max_discount",
  expiresAt: "expires_at",
  usageLimit: "usage_limit",
};

export const PATCH = route(async (req, { params }) => {
  await requireRole(req, ["admin"]);
  const { id } = await params;
  const body = patchSchema.parse(await readJson(req));
  if (body.discountType === "percent" && body.discountValue > 100) {
    throw new ApiError(400, "Percent discount cannot exceed 100.");
  }

  const sets = [];
  const values = [];
  for (const [field, column] of Object.entries(FIELD_COLUMNS)) {
    if (body[field] !== undefined) {
      values.push(body[field]);
      sets.push(`${column} = $${values.length}`);
    }
  }
  values.push(id);
  const { rows } = await query(
    `UPDATE coupons SET ${sets.join(", ")} WHERE id = $${values.length} RETURNING *`,
    values
  );
  if (!rows[0]) throw new ApiError(404, "Coupon not found.");
  return ok({ coupon: mapCoupon(rows[0]) });
});

export const DELETE = route(async (req, { params }) => {
  await requireRole(req, ["admin"]);
  const { id } = await params;
  const { rows } = await query("DELETE FROM coupons WHERE id = $1 RETURNING *", [id]);
  if (!rows[0]) throw new ApiError(404, "Coupon not found.");
  return ok({ removed: mapCoupon(rows[0]) });
});
