import { z } from "zod";
import { query } from "@/lib/server/db";
import { getAuthUser } from "@/lib/server/auth";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";
import { mapDish, DISH_WITH_RATINGS_SELECT } from "@/lib/server/catalog";
import { parseCursorParams, cursorPage } from "@/lib/server/pagination";

export const dynamic = "force-dynamic";

const postSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(1, "Write a few words about this dish.").max(500),
});

function shapeReview(r, viewerId) {
  return {
    id: r.id,
    menuItemId: r.menu_item_id,
    userId: r.user_id,
    userName: r.user_name,
    rating: r.rating,
    body: r.body,
    verifiedPurchase: r.verified_purchase,
    isMine: viewerId ? r.user_id === viewerId : false,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

async function findDish(id) {
  if (!/^[0-9a-f-]{36}$/i.test(id || "")) throw new ApiError(404, "Dish not found.");
  const { rows } = await query(
    `${DISH_WITH_RATINGS_SELECT}
      WHERE m.id = $1 AND m.is_active = true AND r.status = 'approved'`,
    [id]
  );
  if (!rows[0]) throw new ApiError(404, "Dish not found.");
  return rows[0];
}

/** Has this customer a delivered order containing this dish? */
async function hasDeliveredDish(userId, dishId) {
  const { rows } = await query(
    `SELECT 1 FROM orders o JOIN order_items oi ON oi.order_id = o.id
       WHERE o.customer_id = $1 AND oi.menu_item_id = $2 AND o.status = 'delivered' LIMIT 1`,
    [userId, dishId]
  );
  return rows.length > 0;
}

export const GET = route(async (req, { params }) => {
  const { id } = await params;
  const dish = await findDish(id);
  const viewer = await getAuthUser(req).catch(() => null);
  const { limit, cursor } = parseCursorParams(req, { defaultLimit: 10, maxLimit: 50 });

  const pageWhere = ["rev.menu_item_id = $1"];
  const pageParams = [dish.id];
  if (cursor?.createdAt && cursor?.id) {
    pageParams.push(cursor.createdAt, cursor.id);
    pageWhere.push(`(rev.created_at, rev.id) < ($${pageParams.length - 1}, $${pageParams.length})`);
  }
  pageParams.push(limit + 1);

  const [{ rows: fetchedRows }, { rows: summaryRows }] = await Promise.all([
    query(
      `SELECT rev.*, u.name AS user_name
         FROM dish_reviews rev JOIN users u ON u.id = rev.user_id
        WHERE ${pageWhere.join(" AND ")}
        ORDER BY rev.created_at DESC, rev.id DESC LIMIT $${pageParams.length}`,
      pageParams
    ),
    query(
      `SELECT count(*)::int AS count,
              COALESCE(avg(rating),0)::float AS average,
              count(*) FILTER (WHERE rating = 5)::int AS five,
              count(*) FILTER (WHERE rating = 4)::int AS four,
              count(*) FILTER (WHERE rating = 3)::int AS three,
              count(*) FILTER (WHERE rating = 2)::int AS two,
              count(*) FILTER (WHERE rating = 1)::int AS one
         FROM dish_reviews WHERE menu_item_id = $1`,
      [dish.id]
    ),
  ]);

  let canReview = false;
  let myReview = null;
  if (viewer?.role === "customer") {
    const [delivered, { rows: mineRows }] = await Promise.all([
      hasDeliveredDish(viewer.id, dish.id),
      query(
        `SELECT rev.*, u.name AS user_name
           FROM dish_reviews rev JOIN users u ON u.id = rev.user_id
          WHERE rev.menu_item_id = $1 AND rev.user_id = $2 LIMIT 1`,
        [dish.id, viewer.id]
      ),
    ]);
    canReview = delivered;
    if (mineRows[0]) myReview = shapeReview(mineRows[0], viewer.id);
  }

  const page = cursorPage(fetchedRows, limit, (r) => ({ createdAt: r.created_at, id: r.id }));
  const s = summaryRows[0];
  return ok({
    dish: mapDish(dish),
    summary: {
      count: s.count,
      average: Math.round(s.average * 10) / 10,
      distribution: { 5: s.five, 4: s.four, 3: s.three, 2: s.two, 1: s.one },
    },
    reviews: page.rows.map((r) => shapeReview(r, viewer?.id ?? null)),
    nextCursor: page.nextCursor,
    hasMore: page.hasMore,
    canReview,
    myReview,
  });
});

/**
 * Create or update the caller's dish review. Customers may only review
 * a dish that arrived in one of their delivered orders (verified).
 */
export const POST = route(async (req, { params }) => {
  const user = await requireRole(req, ["customer"]);
  const { id } = await params;
  const body = postSchema.parse(await readJson(req));
  const dish = await findDish(id);

  if (!(await hasDeliveredDish(user.id, dish.id))) {
    throw new ApiError(403, "You can only review this dish after a completed delivery that included it.");
  }

  const { rows } = await query(
    `INSERT INTO dish_reviews (menu_item_id, user_id, rating, body, verified_purchase)
     VALUES ($1,$2,$3,$4,true)
     ON CONFLICT (menu_item_id, user_id)
     DO UPDATE SET rating = EXCLUDED.rating, body = EXCLUDED.body,
                   verified_purchase = true, updated_at = now()
     RETURNING *`,
    [dish.id, user.id, body.rating, body.body]
  );
  const review = rows[0];
  return ok(
    { review: shapeReview({ ...review, user_name: user.name }, user.id), updated: review.created_at !== review.updated_at },
    201
  );
});
