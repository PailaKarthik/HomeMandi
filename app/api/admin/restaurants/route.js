import { z } from "zod";
import { query } from "@/lib/server/db";
import { mapRestaurant, uniqueRestaurantSlug } from "@/lib/server/catalog";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";
import { parseOffsetParams, pageMeta } from "@/lib/server/pagination";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(60),
  area: z.string().trim().max(80).default(""),
  cuisine: z.string().trim().max(100).default(""),
  tagline: z.string().trim().max(300).default(""),
  image: z.string().trim().max(500).optional(),
  time: z.string().trim().max(30).default("30–40 min"),
  delivery: z.string().trim().max(60).default(""),
  minOrder: z.number().int().min(0).max(100000).default(199),
  status: z.enum(["approved", "pending"]).default("approved"),
  // Optional: link an existing restaurant-role account as the owner.
  ownerEmail: z.string().trim().toLowerCase().email().optional(),
});

function shape(row) {
  return {
    ...mapRestaurant(row),
    ownerEmail: row.owner_email || "",
    ownerName: row.owner_name || "",
    ownerPhone: row.owner_phone || "",
    createdAt: row.created_at || null,
    analytics: {
      orders: Number(row.order_count || 0),
      ordersToday: Number(row.orders_today || 0),
      revenue: Number(row.revenue || 0),
      revenueToday: Number(row.revenue_today || 0),
      delivered: Number(row.delivered_count || 0),
      cancelled: Number(row.cancelled_count || 0),
      menuItems: Number(row.menu_count || 0),
      activeMenuItems: Number(row.active_menu_count || 0),
      itemsSold: Number(row.items_sold || 0),
    },
  };
}

const RESTAURANT_STATUSES = ["pending", "approved", "rejected", "suspended"];

/**
 * Kitchens with live analytics — offset paginated for the admin panel.
 * Params: ?page=&limit=&status=<status>&q=<name/city/owner>.
 * Returns the page slice, { pagination } (filtered total) and { totals }
 * (count/orders/revenue across ALL kitchens, for the header line).
 */
export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { page, limit, offset } = parseOffsetParams(req, { defaultLimit: 20, maxLimit: 100 });
  const { searchParams } = new URL(req.url);

  const where = [];
  const params = [];
  const status = searchParams.get("status") || "";
  if (RESTAURANT_STATUSES.includes(status)) { params.push(status); where.push(`r.status = $${params.length}`); }
  const q = (searchParams.get("q") || "").trim();
  if (q) {
    params.push(`%${q}%`);
    where.push(`(r.name ILIKE $${params.length} OR r.city ILIKE $${params.length} OR r.cuisine ILIKE $${params.length} OR u.email ILIKE $${params.length} OR u.name ILIKE $${params.length})`);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [countRes, totalsRes, { rows }] = await Promise.all([
    query(
      `SELECT count(*)::int AS n FROM restaurants r LEFT JOIN users u ON u.id = r.owner_id ${whereSql}`,
      params
    ),
    query(
      `SELECT (SELECT count(*)::int FROM restaurants) AS kitchens,
              (SELECT count(*)::int FROM orders) AS orders,
              COALESCE((SELECT SUM(total)::int FROM orders WHERE status <> 'cancelled'), 0) AS revenue`
    ),
    query(
    `SELECT r.*, u.email AS owner_email, u.name AS owner_name, u.phone AS owner_phone,
            ra.review_avg, ra.review_count,
            COALESCE(oa.orders, 0)::int AS order_count,
            COALESCE(oa.orders_today, 0)::int AS orders_today,
            COALESCE(oa.revenue, 0)::int AS revenue,
            COALESCE(oa.revenue_today, 0)::int AS revenue_today,
            COALESCE(oa.delivered, 0)::int AS delivered_count,
            COALESCE(oa.cancelled, 0)::int AS cancelled_count,
            COALESCE(ma.menu_count, 0)::int AS menu_count,
            COALESCE(ma.active_count, 0)::int AS active_menu_count,
            COALESCE(ia.items_sold, 0)::int AS items_sold
       FROM restaurants r
       LEFT JOIN users u ON u.id = r.owner_id
       LEFT JOIN (
         SELECT restaurant_id, avg(rating)::float AS review_avg, count(*)::int AS review_count
           FROM reviews GROUP BY restaurant_id
       ) ra ON ra.restaurant_id = r.id
       LEFT JOIN (
         SELECT restaurant_id,
                count(*)::int AS orders,
                count(*) FILTER (WHERE created_at >= date_trunc('day', now()))::int AS orders_today,
                COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled'), 0)::int AS revenue,
                COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled' AND created_at >= date_trunc('day', now())), 0)::int AS revenue_today,
                count(*) FILTER (WHERE status = 'delivered')::int AS delivered,
                count(*) FILTER (WHERE status = 'cancelled')::int AS cancelled
           FROM orders GROUP BY restaurant_id
       ) oa ON oa.restaurant_id = r.id
       LEFT JOIN (
         SELECT restaurant_id, count(*)::int AS menu_count,
                count(*) FILTER (WHERE is_active)::int AS active_count
           FROM menu_items GROUP BY restaurant_id
       ) ma ON ma.restaurant_id = r.id
       LEFT JOIN (
         SELECT o.restaurant_id, COALESCE(SUM(oi.qty), 0)::int AS items_sold
           FROM order_items oi JOIN orders o ON o.id = oi.order_id
          WHERE o.status <> 'cancelled' GROUP BY o.restaurant_id
       ) ia ON ia.restaurant_id = r.id
       ${whereSql}
      ORDER BY COALESCE(oa.orders, 0) DESC, r.created_at DESC, r.id DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    ),
  ]);
  const t = totalsRes.rows[0];
  return ok({
    restaurants: rows.map(shape),
    pagination: pageMeta(countRes.rows[0].n, page, limit),
    totals: { kitchens: t.kitchens, orders: t.orders, revenue: t.revenue },
  });
});

/** Admins can add a kitchen directly (live immediately, or pending review). */
export const POST = route(async (req) => {
  await requireRole(req, ["admin"]);
  const body = createSchema.parse(await readJson(req));

  let ownerId = null;
  let owner = null;
  if (body.ownerEmail) {
    const { rows: ownerRows } = await query("SELECT id, email, name FROM users WHERE email = $1", [body.ownerEmail]);
    if (!ownerRows[0]) {
      throw new ApiError(400, `No user found with email ${body.ownerEmail}. Register them as a restaurant owner first, or leave the owner blank.`);
    }
    owner = ownerRows[0];
    ownerId = owner.id;
  }

  const slug = await uniqueRestaurantSlug(body.name);
  const { rows } = await query(
    `INSERT INTO restaurants (owner_id, slug, name, city, area, cuisine, time_text, min_order, image, tagline, delivery, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     RETURNING *`,
    [
      ownerId, slug, body.name, body.city, body.area || "", body.cuisine || "",
      body.time, body.minOrder, body.image || "/images/placeholder-food.webp",
      body.tagline || "", body.delivery || "", body.status,
    ]
  );
  return ok({ restaurant: shape({ ...rows[0], owner_email: owner?.email, owner_name: owner?.name }) }, 201);
});
