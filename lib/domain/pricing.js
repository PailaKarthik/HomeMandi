/**
 * Single source of truth for order money math (server-side, rupees as ints).
 * Mirrors the checkout page preview exactly:
 * - discount from coupon: percent (capped) or flat, gated by min order
 * - GST 5% on the discounted subtotal
 * - delivery free from ₹299 (on discounted subtotal), else ₹30
 * - steel-thali deposit ₹99 per order (refundable)
 */

export const GST_RATE = 0.05;
export const FREE_DELIVERY_FROM = 299;
export const DELIVERY_FEE = 30;
export const THALI_DEPOSIT = 99;

export function couponDiscount(coupon, subtotal) {
  if (!coupon || subtotal <= 0) return 0;
  if (coupon.min_order != null && subtotal < Number(coupon.min_order)) {
    throw new Error(`Coupon needs a minimum order of ₹${Number(coupon.min_order)}.`);
  }
  let discount;
  if (coupon.discount_type === "percent") {
    discount = Math.round((subtotal * Number(coupon.discount_value)) / 100);
    if (coupon.max_discount != null) {
      discount = Math.min(discount, Number(coupon.max_discount));
    }
  } else {
    discount = Number(coupon.discount_value);
  }
  return Math.max(0, Math.min(discount, subtotal));
}

export function priceOrder(subtotal, discount = 0) {
  const discounted = Math.max(0, subtotal - discount);
  const gst = Math.round(discounted * GST_RATE);
  const delivery = discounted >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  const deposit = THALI_DEPOSIT;
  const total = discounted + gst + delivery + deposit;
  return { subtotal, discount, gst, delivery, deposit, total };
}

/** Validate a coupon row for use; throws Error with a user-facing reason. */
export function assertCouponUsable(coupon, subtotal) {
  if (!coupon) throw new Error("Invalid coupon code.");
  if (!coupon.is_active) throw new Error("This coupon is no longer active.");
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    throw new Error("This coupon has expired.");
  }
  if (coupon.usage_limit != null && coupon.used_count >= coupon.usage_limit) {
    throw new Error("This coupon has reached its usage limit.");
  }
  // couponDiscount also enforces min_order and caps at subtotal.
  return couponDiscount(coupon, subtotal);
}
