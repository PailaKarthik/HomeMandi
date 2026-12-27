import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole } from "@/lib/server/http";
import { mapCoupon } from "@/lib/server/catalog";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(32),
  title: z.string().trim().max(120).default(""),
  discountType: z.enum(["percent", "flat"]),
  discountValue: z.number().int().min(1).max(100000),
  minOrder: z.number().int().min(0).default(0),
  maxDiscount: z.number().int().min(1).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  usageLimit: z.number().int().min(1).nullable().optional(),
});

const shape = mapCoupon;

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
    `INSERT INTO coupons (code, title, discount_type, discount_value, min_order, max_discount, expires_at, usage_limit)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [body.code, body.title, body.discountType, body.discountValue, body.minOrder, body.maxDiscount ?? null, body.expiresAt ?? null, body.usageLimit ?? null]
  );
  return ok({ coupon: shape(rows[0]) }, 201);
});
