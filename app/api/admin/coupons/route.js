import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(32),
  title: z.string().trim().max(120).default(""),
  discountType: z.enum(["percent", "flat"]),
  discountValue: z.number().int().min(1).max(100000),
  minOrder: z.number().int().min(0).default(0),
  maxDiscount: z.number().int().min(1).nullable().optional(),
});

function shape(c) {
  return {
    id: c.id, code: c.code, title: c.title,
    discountType: c.discount_type, discountValue: c.discount_value,
    minOrder: c.min_order, maxDiscount: c.max_discount,
    isActive: c.is_active, expiresAt: c.expires_at,
    usageLimit: c.usage_limit, usedCount: c.used_count,
  };
}

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query("SELECT * FROM coupons ORDER BY created_at DESC");
  return ok({ coupons: rows.map(shape) });
});

export const POST = route(async (req) => {
  await requireRole(req, ["admin"]);
  const body = createSchema.parse(await readJson(req));
  if (body.discountType === "percent" && body.discountValue > 100) {
    return ok({ error: "Percent discount cannot exceed 100." }, 400);
  }
  const { rows } = await query(
    `INSERT INTO coupons (code, title, discount_type, discount_value, min_order, max_discount)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [body.code, body.title, body.discountType, body.discountValue, body.minOrder, body.maxDiscount ?? null]
  );
  return ok({ coupon: shape(rows[0]) }, 201);
});
