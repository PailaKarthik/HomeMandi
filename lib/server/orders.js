/**
 * Shared order read model for every role's API routes:
 * one SELECT that joins restaurant, delivery assignment and line items,
 * plus the row -> API shape mapper. Kept here (not in a route file) so
 * routes never import from each other.
 */
export const ORDER_SELECT = `
  SELECT o.*,
         r.name AS restaurant_name, r.slug AS restaurant_slug,
         da.status AS assignment_status, da.rider_id AS rider_id, du.name AS rider_name,
         COALESCE((
           SELECT json_agg(json_build_object(
             'id', oi.id,
             'menuItemId', oi.menu_item_id,
             'name', oi.name,
             'price', oi.price,
             'qty', oi.qty,
             'lineTotal', oi.line_total,
             'image', COALESCE(mi.image, '/images/placeholder-food.webp')
           ) ORDER BY oi.id)
           FROM order_items oi LEFT JOIN menu_items mi ON mi.id = oi.menu_item_id
           WHERE oi.order_id = o.id
         ), '[]'::json) AS items
    FROM orders o
    JOIN restaurants r ON r.id = o.restaurant_id
    LEFT JOIN delivery_assignments da ON da.order_id = o.id
    LEFT JOIN users du ON du.id = da.rider_id
`;

export function shapeOrder(row) {
  return {
    id: row.id,
    publicId: row.public_id,
    restaurantId: row.restaurant_id,
    restaurantName: row.restaurant_name,
    restaurantSlug: row.restaurant_slug,
    status: row.status,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    subtotal: row.subtotal,
    discount: row.discount,
    gst: row.gst,
    delivery: row.delivery_fee,
    deposit: row.deposit,
    total: row.total,
    couponCode: row.coupon_code,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    address: row.address,
    city: row.city,
    assignmentStatus: row.assignment_status,
    riderName: row.rider_name,
    items: row.items || [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
