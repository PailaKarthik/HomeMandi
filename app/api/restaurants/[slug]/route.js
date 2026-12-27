import { query } from "@/lib/server/db";
import { mapRestaurant, fetchMenuGrouped, REVIEW_AGG_JOIN } from "@/lib/server/catalog";
import { route, ok, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req, { params }) => {
  const { slug } = await params;
  const { rows } = await query(
    `SELECT restaurants.*, ra.review_avg, ra.review_count
       FROM restaurants ${REVIEW_AGG_JOIN}
      WHERE restaurants.slug = $1 AND restaurants.status = 'approved'`,
    [slug]
  );
  if (!rows[0]) throw new ApiError(404, "Kitchen not found.");
  const restaurant = mapRestaurant(rows[0]);
  const menu = await fetchMenuGrouped(restaurant.id);
  return ok({ restaurant, menu });
});
