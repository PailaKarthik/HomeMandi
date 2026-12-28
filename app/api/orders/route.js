import { z } from "zod";
import { randomInt } from "node:crypto";
import { query, withTransaction } from "@/lib/server/db";
import { priceOrder, assertCouponUsable } from "@/lib/domain/pricing";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";
import { ORDER_SELECT, shapeOrder } from "@/lib/server/orders";
import { notifyUsers } from "@/lib/server/notify";
import { parseCursorParams, cursorPage } from "@/lib/server/pagination";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  items: z
    .array(z.object({ id: z.string().uuid(), qty: z.number().int().min(1).max(50) }))
    .min(1, "Your cart is empty")
    .max(100),
  address: z.object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(10, "Phone needs at least 10 digits").max(20),
    address: z.string().trim().min(8, "Please enter a fuller address").max(300),
    city: z.string().trim().min(2).max(60),
  }),
  addressId: z.string().uuid().optional(),
  paymentMethod: z.enum(["upi", "card", "cod"]),
  couponCode: z.string().trim().max(32).optional(),
});

/**
 * Customer order history — cursor paginated (newest first) with the
 * filters applied server-side: ?status=active|delivered|cancelled|<status>,
 * ?since=<ISO timestamp>, ?q=<order number or restaurant name>.
 * Returns { orders, nextCursor, hasMore }.
 */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer"]);
  const { searchParams } = new URL(req.url);
  const { limit, cursor } = parseCursorParams(req, { defaultLimit: 20, maxLimit: 50 });

  const where = ["o.customer_id = $1"];
  const params = [user.id];
  const status = searchParams.get("status") || "";
  if (status === "active") where.push("o.status NOT IN ('delivered', 'cancelled')");
  else if (status) { params.push(status); where.push(`o.status = $${params.length}`); }
  const since = searchParams.get("since") || "";
  if (since && !Number.isNaN(Date.parse(since))) { params.push(since); where.push(`o.created_at >= $${params.length}`); }
  const q = (searchParams.get("q") || "").trim();
  if (q) {
    params.push(`%${q}%`);
    where.push(`(o.public_id ILIKE $${params.length} OR r.name ILIKE $${params.length})`);
  }
  if (cursor?.createdAt && cursor?.id) {
    params.push(cursor.createdAt, cursor.id);
    where.push(`(o.created_at, o.id) < ($${params.length - 1}, $${params.length})`);
  }
  params.push(limit + 1);

  const { rows } = await query(
    `${ORDER_SELECT}
      WHERE ${where.join(" AND ")}
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $${params.length}`,
    params
  );
  const page = cursorPage(rows, limit, (r) => ({ createdAt: r.created_at, id: r.id }));
  return ok({ orders: page.rows.map(shapeOrder), nextCursor: page.nextCursor, hasMore: page.hasMore });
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

    // Saved-address checkout: the DB row (owned by this customer) wins
    // over client-sent fields, so the order snapshot can't be tampered.
    if (body.addressId) {
      const { rows: addrRows } = await client.query(
        "SELECT * FROM addresses WHERE id = $1 AND user_id = $2",
        [body.addressId, user.id]
      );
      const saved = addrRows[0];
      if (!saved) throw new ApiError(400, "Please choose a saved delivery address.");
      body.address = {
        name: saved.name,
        phone: saved.phone,
        address: [saved.address_line, saved.landmark, saved.pincode ? `- ${saved.pincode}` : ""].filter(Boolean).join(", "),
        city: saved.city,
      };
    }

    // Group by restaurant — a mixed cart becomes one order per kitchen.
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

    // Coupon: validated against the whole cart, applied to the largest order.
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

  // Notifications after commit (best-effort): kitchen owner + customer.
  const restaurantIds = [...new Set(created.map((o) => o.restaurantId))];
  const { rows: ownerRows } = await query(
    "SELECT id, owner_id FROM restaurants WHERE id = ANY($1::uuid[])",
    [restaurantIds]
  );
  const ownerByRestaurant = new Map(ownerRows.map((r) => [r.id, r.owner_id]));
  for (const o of created) {
    await notifyUsers([ownerByRestaurant.get(o.restaurantId)], {
      type: "order_placed",
      title: `New order ${o.publicId}`,
      body: "A customer just ordered — please confirm it in your dashboard.",
      orderId: o.id,
    });
    await notifyUsers([user.id], {
      type: "order_placed",
      title: `Order ${o.publicId} placed`,
      body: "The kitchen has received your order — we'll keep you posted.",
      orderId: o.id,
    });
  }

  return ok({ orders: created }, 201);
});
