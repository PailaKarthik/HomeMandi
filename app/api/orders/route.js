import { z } from "zod";
import { randomInt } from "node:crypto";
import { query, withTransaction } from "@/lib/db";
import { priceOrder, assertCouponUsable } from "@/lib/pricing";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  items: z
    .array(z.object({ id: z.string().uuid(), qty: z.number().int().min(1).max(50) }))
    .min(1, "Your basket is empty")
    .max(100),
  address: z.object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(10, "Phone needs at least 10 digits").max(20),
    address: z.string().trim().min(8, "Please enter a fuller address").max(300),
    city: z.string().trim().min(2).max(60),
  }),
  paymentMethod: z.enum(["upi", "card", "cod"]),
  couponCode: z.string().trim().max(32).optional(),
});

const ORDER_SELECT = `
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

function shapeOrder(row) {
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

export { shapeOrder, ORDER_SELECT };

export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer"]);
  const { rows } = await query(
    `${ORDER_SELECT} WHERE o.customer_id = $1 ORDER BY o.created_at DESC LIMIT 100`,
    [user.id]
  );
  return ok({ orders: rows.map(shapeOrder) });
});

async function makePublicId(client) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const id = `HM${randomInt(100000, 1000000)}`;
    const { rows } = await client.query("SELECT 1 FROM orders WHERE public_id = $1", [id]);
    if (!rows[0]) return id;
  }
  throw new ApiError(500, "Could not generate an order number. Please retry.");
}

export const POST = route(async (req) => {
  const user = await requireRole(req, ["customer"]);
  const body = createSchema.parse(await readJson(req));

  const created = await withTransaction(async (client) => {
    const ids = [...new Set(body.items.map((i) => i.id))];
    const { rows: menuRows } = await client.query(
      `SELECT m.id, m.name, m.price, m.restaurant_id, r.name AS restaurant_name, r.min_order
         FROM menu_items m JOIN restaurants r ON r.id = m.restaurant_id
        WHERE m.id = ANY($1) AND m.is_active = true AND r.status = 'approved'`,
      [ids]
    );
    const byId = new Map(menuRows.map((r) => [r.id, r]));
    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length) {
      throw new ApiError(400, "Some items are unavailable or the kitchen is not accepting orders. Please refresh the menu.");
    }

    // Group by restaurant — a mixed basket becomes one order per kitchen.
    const groups = new Map();
    for (const item of body.items) {
      const menu = byId.get(item.id);
      if (!groups.has(menu.restaurant_id)) {
        groups.set(menu.restaurant_id, { restaurantId: menu.restaurant_id, restaurantName: menu.restaurant_name, minOrder: menu.min_order, lines: [] });
      }
      groups.get(menu.restaurant_id).lines.push({ menu, qty: item.qty });
    }
    for (const g of groups.values()) {
      g.subtotal = g.lines.reduce((s, l) => s + l.menu.price * l.qty, 0);
      if (g.subtotal < g.minOrder) {
        throw new ApiError(400, `“${g.restaurantName}” needs a minimum order of ₹${g.minOrder}.`);
      }
    }

    // Coupon: validated against the whole basket, allocated to the largest order.
    let coupon = null;
    let couponDiscountTotal = 0;
    const grandSubtotal = [...groups.values()].reduce((s, g) => s + g.subtotal, 0);
    if (body.couponCode) {
      const { rows: couponRows } = await client.query(
        "SELECT * FROM coupons WHERE code = $1 FOR UPDATE",
        [body.couponCode.trim().toUpperCase()]
      );
      coupon = couponRows[0];
      try {
        couponDiscountTotal = assertCouponUsable(coupon, grandSubtotal);
      } catch (err) {
        throw new ApiError(400, err.message);
      }
    }
    const largest = [...groups.values()].reduce((a, b) => (b.subtotal > a.subtotal ? b : a));

    const orders = [];
    for (const g of groups.values()) {
      const discount = coupon && g === largest ? Math.min(couponDiscountTotal, g.subtotal) : 0;
      const priced = priceOrder(g.subtotal, discount);
      const publicId = await makePublicId(client);
      const paymentStatus = body.paymentMethod === "cod" ? "pending" : "paid";
      const { rows: orderRows } = await client.query(
        `INSERT INTO orders
           (public_id, customer_id, restaurant_id, status, payment_method, payment_status,
            subtotal, discount, gst, delivery_fee, deposit, total, coupon_code,
            customer_name, customer_phone, address, city)
         VALUES ($1,$2,$3,'placed',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
         RETURNING id, public_id, status, total`,
        [
          publicId, user.id, g.restaurantId, body.paymentMethod, paymentStatus,
          priced.subtotal, priced.discount, priced.gst, priced.delivery, priced.deposit, priced.total,
          coupon ? coupon.code : null,
          body.address.name, body.address.phone, body.address.address, body.address.city,
        ]
      );
      const order = orderRows[0];
      for (const line of g.lines) {
        await client.query(
          "INSERT INTO order_items (order_id, menu_item_id, name, price, qty, line_total) VALUES ($1,$2,$3,$4,$5,$6)",
          [order.id, line.menu.id, line.menu.name, line.menu.price, line.qty, line.menu.price * line.qty]
        );
      }
      orders.push({
        id: order.id,
        publicId: order.public_id,
        restaurantId: g.restaurantId,
        restaurantName: g.restaurantName,
        status: order.status,
        total: order.total,
        subtotal: priced.subtotal,
        discount: priced.discount,
        gst: priced.gst,
        delivery: priced.delivery,
        deposit: priced.deposit,
      });
    }

    if (coupon) {
      await client.query("UPDATE coupons SET used_count = used_count + 1 WHERE id = $1", [coupon.id]);
    }
    return orders;
  });

  return ok({ orders: created }, 201);
});
