import { z } from "zod";
import { query } from "@/lib/server/db";
import { getAuthUser } from "@/lib/server/auth";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";
import { parseCursorParams, cursorPage } from "@/lib/server/pagination";

export const dynamic = "force-dynamic";

const postSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(1, "Write a few words about your meal.").max(500),
});

function shapeReview(r, viewerId) {
  return {
    id: r.id,
    restaurantId: r.restaurant_id,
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

async function findRestaurant(slug) {
  const { rows } = await query(
    "SELECT id, name FROM restaurants WHERE slug = $1 AND status = 'approved'",
    [slug]
  );
  if (!rows[0]) throw new ApiError(404, "Kitchen not found.");
  return rows[0];
}

export const GET = route(async (req, { params }) => {
  const { slug } = await params;
  const restaurant = await findRestaurant(slug);
  const viewer = await getAuthUser(req).catch(() => null);
  const { limit, cursor } = parseCursorParams(req, { defaultLimit: 10, maxLimit: 50 });

  const pageWhere = ["rev.restaurant_id = $1"];
  const pageParams = [restaurant.id];
  if (cursor?.createdAt && cursor?.id) {
    pageParams.push(cursor.createdAt, cursor.id);
    pageWhere.push(`(rev.created_at, rev.id) < ($${pageParams.length - 1}, $${pageParams.length})`);
  }
  pageParams.push(limit + 1);

  const [{ rows: fetchedRows }, { rows: summaryRows }] = await Promise.all([
    query(
      `SELECT rev.*, u.name AS user_name
         FROM reviews rev JOIN users u ON u.id = rev.user_id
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
         FROM reviews WHERE restaurant_id = $1`,
      [restaurant.id]
    ),
  ]);

  let canReview = false;
  let myReview = null;
  if (viewer?.role === "customer") {
    const [{ rows: delivered }, { rows: mineRows }] = await Promise.all([
      query(
        "SELECT 1 FROM orders WHERE customer_id = $1 AND restaurant_id = $2 AND status = 'delivered' LIMIT 1",
        [viewer.id, restaurant.id]
      ),
      // My review is fetched directly — it may sit beyond the current page.
      query(
        `SELECT rev.*, u.name AS user_name
           FROM reviews rev JOIN users u ON u.id = rev.user_id
          WHERE rev.restaurant_id = $1 AND rev.user_id = $2 LIMIT 1`,
        [restaurant.id, viewer.id]
      ),
    ]);
    canReview = delivered.length > 0;
    if (mineRows[0]) myReview = shapeReview(mineRows[0], viewer.id);
  }

  const page = cursorPage(fetchedRows, limit, (r) => ({ createdAt: r.created_at, id: r.id }));
  const s = summaryRows[0];
  return ok({
    restaurantId: restaurant.id,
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
 * Create or update the caller's review. Customers may only review a
 * kitchen where they have a delivered order (verified purchase).
 */
export const POST = route(async (req, { params }) => {
  const user = await requireRole(req, ["customer"]);
  const { slug } = await params;
  const body = postSchema.parse(await readJson(req));
  const restaurant = await findRestaurant(slug);

  const { rows: delivered } = await query(
    "SELECT 1 FROM orders WHERE customer_id = $1 AND restaurant_id = $2 AND status = 'delivered' LIMIT 1",
    [user.id, restaurant.id]
  );
  if (!delivered[0]) {
    throw new ApiError(403, "You can only review a kitchen after a completed delivery from it.");
  }

  const { rows } = await query(
    `INSERT INTO reviews (restaurant_id, user_id, rating, body, verified_purchase)
     VALUES ($1,$2,$3,$4,true)
     ON CONFLICT (restaurant_id, user_id)
     DO UPDATE SET rating = EXCLUDED.rating, body = EXCLUDED.body,
                   verified_purchase = true, updated_at = now()
     RETURNING *`,
    [restaurant.id, user.id, body.rating, body.body]
  );
  const review = rows[0];
  return ok(
    { review: shapeReview({ ...review, user_name: user.name }, user.id), updated: review.created_at !== review.updated_at },
    201
  );
});
