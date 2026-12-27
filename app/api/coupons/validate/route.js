import { z } from "zod";
import { query } from "@/lib/server/db";
import { assertCouponUsable } from "@/lib/domain/pricing";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

const schema = z.object({
  code: z.string().trim().min(2).max(32),
  subtotal: z.number().int().min(0),
});

export const POST = route(async (req) => {
  await requireRole(req, ["customer", "admin"]);
  const body = schema.parse(await readJson(req));
  const { rows } = await query("SELECT * FROM coupons WHERE code = $1", [body.code.trim().toUpperCase()]);
  const coupon = rows[0];
  let discount;
  try {
    discount = assertCouponUsable(coupon, body.subtotal);
  } catch (err) {
    throw new ApiError(400, err.message);
  }
  return ok({
    code: coupon.code,
    title: coupon.title,
    discount,
    discountType: coupon.discount_type,
    discountValue: coupon.discount_value,
  });
});
