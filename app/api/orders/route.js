
import { z } from "zod";
import { randomInt, randomUUID } from "node:crypto";
import { query, withTransaction } from "@/lib/server/db";
import {
  priceOrder,
  assertCouponUsable,
  FREE_DELIVERY_FROM,
} from "@/lib/domain/pricing";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";
import { ORDER_SELECT, shapeOrder } from "@/lib/server/orders";
import { splitFood } from "@/lib/server/earnings";
import { notifyUsers } from "@/lib/server/notify";
import { parseCursorParams, cursorPage } from "@/lib/server/pagination";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        qty: z.number().int().min(1).max(50),
      })
    )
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
  includeDeposit: z.boolean().default(false),
});

/**
 * Supports both:
 * 1. The exported query function.
 * 2. A PostgreSQL transaction client.
 */
async function getDeliveryRewardState(db, customerId) {
  const runQuery =
    typeof db === "function" ? db : db.query.bind(db);

  const { rows: completedRows } = await runQuery(
    `SELECT COUNT(*)::int AS completed_count
       FROM (
         SELECT checkout_id
           FROM orders
          WHERE customer_id = $1
          GROUP BY checkout_id
         HAVING BOOL_AND(status = 'delivered')
       ) completed_checkouts`,
    [customerId]
  );

  const { rows: reservationRows } = await runQuery(
    `SELECT EXISTS (
       SELECT 1
         FROM orders
        WHERE customer_id = $1
        GROUP BY checkout_id
       HAVING BOOL_OR(free_delivery_reward)
          AND BOOL_AND(status <> 'cancelled')
          AND NOT BOOL_AND(status = 'delivered')
     ) AS has_reserved_reward`,
    [customerId]
  );

  const completedCount = Number(completedRows[0]?.completed_count || 0);
  const hasReservedReward = Boolean(
    reservationRows[0]?.has_reserved_reward
  );

  return {
    completedCount,
    freeDeliveryAvailable:
      (completedCount + 1) % 5 === 0 && !hasReservedReward,
  };
}

/**
 * Customer order history — cursor paginated.
 */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer"]);
  const { searchParams } = new URL(req.url);

  const { limit, cursor } = parseCursorParams(req, {
    defaultLimit: 20,
    maxLimit: 50,
  });

  const where = ["o.customer_id = $1"];
  const params = [user.id];

  const status = searchParams.get("status") || "";

  if (status === "active") {
    where.push("o.status NOT IN ('delivered', 'cancelled')");
  } else if (status) {
    params.push(status);
    where.push(`o.status = $${params.length}`);
  }

  const since = searchParams.get("since") || "";

  if (since && !Number.isNaN(Date.parse(since))) {
    params.push(since);
    where.push(`o.created_at >= $${params.length}`);
  }

  const q = (searchParams.get("q") || "").trim();

  if (q) {
    params.push(`%${q}%`);
    where.push(
      `(o.public_id ILIKE $${params.length} OR r.name ILIKE $${params.length})`
    );
  }

  if (cursor?.createdAt && cursor?.id) {
    params.push(cursor.createdAt, cursor.id);
    where.push(
      `(o.created_at, o.id) < ($${params.length - 1}, $${params.length})`
    );
  }

  params.push(limit + 1);

  const { rows } = await query(
    `${ORDER_SELECT}
      WHERE ${where.join(" AND ")}
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $${params.length}`,
    params
  );

  const page = cursorPage(rows, limit, (r) => ({
    createdAt: r.created_at,
    id: r.id,
  }));

  const rewardState = await getDeliveryRewardState(query, user.id);

  return ok({
    orders: page.rows.map(shapeOrder),
    nextCursor: page.nextCursor,
    hasMore: page.hasMore,
    freeDeliveryAvailable: rewardState.freeDeliveryAvailable,
    completedCheckouts: rewardState.completedCount,
  });
});

async function makePublicId(client) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const id = `HM${randomInt(100000, 1000000)}`;

    const { rows } = await client.query(
      "SELECT 1 FROM orders WHERE public_id = $1",
      [id]
    );

    if (!rows[0]) return id;
  }

  throw new ApiError(500, "Could not generate an order number. Please retry.");
}

export const POST = route(async (req) => {
  const user = await requireRole(req, ["customer"]);
  const body = createSchema.parse(await readJson(req));

  const created = await withTransaction(async (client) => {
    // Serialize checkout creation for this customer.
    const { rows: customerRows } = await client.query(
      "SELECT id FROM users WHERE id = $1 FOR UPDATE",
      [user.id]
    );

    if (!customerRows[0]) {
      throw new ApiError(404, "Customer account not found.");
    }

    const rewardState = await getDeliveryRewardState(client, user.id);

    // This flag represents only the fifth-checkout reward.
    // The ₹500 threshold is evaluated separately for each restaurant order.
    const hasFreeDeliveryReward = rewardState.freeDeliveryAvailable;
    const checkoutId = randomUUID();

    const ids = [...new Set(body.items.map((item) => item.id))];

    const { rows: menuRows } = await client.query(
      `SELECT m.id, m.name, m.price, m.restaurant_id,
              r.name AS restaurant_name, r.min_order
         FROM menu_items m
         JOIN restaurants r ON r.id = m.restaurant_id
        WHERE m.id = ANY($1)
          AND m.is_active = true
          AND r.status = 'approved'`,
      [ids]
    );

    const byId = new Map(menuRows.map((row) => [row.id, row]));
    const missing = ids.filter((id) => !byId.has(id));

    if (missing.length) {
      throw new ApiError(
        400,
        "Some items are unavailable or the kitchen is not accepting orders. Please refresh the menu."
      );
    }

    if (body.addressId) {
      const { rows: addressRows } = await client.query(
        "SELECT * FROM addresses WHERE id = $1 AND user_id = $2",
        [body.addressId, user.id]
      );

      const saved = addressRows[0];

      if (!saved) {
        throw new ApiError(400, "Please choose a saved delivery address.");
      }

      body.address = {
        name: saved.name,
        phone: saved.phone,
        address: [
          saved.address_line,
          saved.landmark,
          saved.pincode ? `- ${saved.pincode}` : "",
        ].filter(Boolean).join(", "),
        city: saved.city,
      };
    }

    const groups = new Map();

    for (const item of body.items) {
      const menu = byId.get(item.id);

      if (!groups.has(menu.restaurant_id)) {
        groups.set(menu.restaurant_id, {
          restaurantId: menu.restaurant_id,
          restaurantName: menu.restaurant_name,
          minOrder: menu.min_order,
          lines: [],
        });
      }

      groups.get(menu.restaurant_id).lines.push({
        menu,
        qty: item.qty,
      });
    }

    for (const group of groups.values()) {
      group.subtotal = group.lines.reduce(
        (sum, line) => sum + line.menu.price * line.qty,
        0
      );

      if (group.subtotal < group.minOrder) {
        throw new ApiError(
          400,
          `“${group.restaurantName}” needs a minimum order of ₹${group.minOrder}.`
        );
      }
    }

    let coupon = null;
    let couponDiscountTotal = 0;

    const grandSubtotal = [...groups.values()].reduce(
      (sum, group) => sum + group.subtotal,
      0
    );

    if (body.couponCode) {
      const { rows: couponRows } = await client.query(
        "SELECT * FROM coupons WHERE code = $1 FOR UPDATE",
        [body.couponCode.trim().toUpperCase()]
      );

      coupon = couponRows[0];

      try {
        couponDiscountTotal = assertCouponUsable(coupon, grandSubtotal);
      } catch (error) {
        throw new ApiError(400, error.message);
      }
    }

    const largest = [...groups.values()].reduce(
      (a, b) => (b.subtotal > a.subtotal ? b : a)
    );

    const { rows: [commission] } = await client.query(
      "SELECT restaurant_pct, rider_earning FROM commission_settings WHERE id = 1"
    );

    if (!commission) {
      throw new ApiError(
        500,
        "Commission settings are unavailable. Please contact support."
      );
    }

    const orders = [];

    for (const group of groups.values()) {
      const discount =
        coupon && group === largest
          ? Math.min(couponDiscountTotal, group.subtotal)
          : 0;

      // Free delivery applies if this restaurant order exceeds ₹500
      // OR the customer has earned the fifth-checkout reward.
      const qualifiesBySubtotal = group.subtotal > FREE_DELIVERY_FROM;
      const hasFreeDelivery =
        qualifiesBySubtotal || hasFreeDeliveryReward;

      const priced = priceOrder(
        group.subtotal,
        discount,
        body.includeDeposit,
        hasFreeDelivery
      );

      const share = splitFood(
        priced.subtotal,
        priced.discount,
        commission.restaurant_pct
      );

      const publicId = await makePublicId(client);

      const paymentStatus =
        body.paymentMethod === "cod" ? "pending" : "paid";

      const { rows: orderRows } = await client.query(
        `INSERT INTO orders
           (public_id, checkout_id, free_delivery_reward,
            customer_id, restaurant_id, status, payment_method, payment_status,
            subtotal, discount, gst, delivery_fee, deposit, total, coupon_code,
            customer_name, customer_phone, address, city,
            restaurant_pct, restaurant_earning, platform_earning, rider_earning)
         VALUES
           ($1,$2,$3,$4,$5,'placed',$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,
           $19,$20,$21,$22)
         RETURNING id, public_id, status, total`,
        [
          publicId,
          checkoutId,
          hasFreeDeliveryReward,
          user.id,
          group.restaurantId,
          body.paymentMethod,
          paymentStatus,
          priced.subtotal,
          priced.discount,
          priced.gst,
          priced.delivery,
          priced.deposit,
          priced.total,
          coupon ? coupon.code : null,
          body.address.name,
          body.address.phone,
          body.address.address,
          body.address.city,
          commission.restaurant_pct,
          share.restaurant,
          share.platform,
          commission.rider_earning,
        ]
      );

      const order = orderRows[0];

      for (const line of group.lines) {
        await client.query(
          `INSERT INTO order_items
             (order_id, menu_item_id, name, price, qty, line_total)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [
            order.id,
            line.menu.id,
            line.menu.name,
            line.menu.price,
            line.qty,
            line.menu.price * line.qty,
          ]
        );
      }

      orders.push({
        id: order.id,
        publicId: order.public_id,
        restaurantId: group.restaurantId,
        restaurantName: group.restaurantName,
        status: order.status,
        total: order.total,
        subtotal: priced.subtotal,
        discount: priced.discount,
        gst: priced.gst,
        delivery: priced.delivery,
        deposit: priced.deposit,
        freeDeliveryReward: hasFreeDeliveryReward,
      });
    }

    if (coupon) {
      await client.query(
        "UPDATE coupons SET used_count = used_count + 1 WHERE id = $1",
        [coupon.id]
      );
    }

    return orders;
  });

  // Notify after the transaction commits.
  const restaurantIds = [
    ...new Set(created.map((order) => order.restaurantId)),
  ];

  const { rows: ownerRows } = await query(
    "SELECT id, owner_id FROM restaurants WHERE id = ANY($1::uuid[])",
    [restaurantIds]
  );

  const ownerByRestaurant = new Map(
    ownerRows.map((row) => [row.id, row.owner_id])
  );

  for (const order of created) {
    await notifyUsers([ownerByRestaurant.get(order.restaurantId)], {
      type: "order_placed",
      title: `New order ${order.publicId}`,
      body: "A customer just ordered — please confirm it in your dashboard.",
      orderId: order.id,
    });

    await notifyUsers([user.id], {
      type: "order_placed",
      title: `Order ${order.publicId} placed`,
      body: "The kitchen has received your order — we'll keep you posted.",
      orderId: order.id,
    });
  }

  return ok({ orders: created }, 201);
});
