/** Whole rupees. The platform gets the remainder, so the two shares always add up. */
export function splitFood(subtotal, discount, restaurantPct) {
  const eligible = Math.max(0, subtotal - discount);
  const restaurant = Math.round((eligible * restaurantPct) / 100);
  return { restaurant, platform: eligible - restaurant };
}

/** Call inside the delivery transaction. Uses the amounts saved on the order. */
export async function recordEarnings(client, order) {
  if (order.restaurant_earning == null) return; // placed before commission tracking
  await client.query(
    `INSERT INTO earnings_ledger (order_id, account_type, recipient_user_id, amount)
     VALUES ($1, 'restaurant', (SELECT owner_id FROM restaurants WHERE id = $2), $3),
            ($1, 'platform', NULL, $4),
            ($1, 'rider', $5, $6)
     ON CONFLICT (order_id, account_type) DO NOTHING`,
    [order.id, order.restaurant_id, order.restaurant_earning, order.platform_earning, order.rider_id, order.rider_earning]
  );
}
