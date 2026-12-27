import { query } from "@/lib/server/db";
import { route, ok, requireRole, ApiError } from "@/lib/server/http";

/** Delete a review: the author, or any admin (moderation). */
export const DELETE = route(async (req, { params }) => {
  const user = await requireRole(req, ["customer", "restaurant", "delivery", "admin"]);
  const { id } = await params;

  const { rows } = await query("SELECT user_id FROM reviews WHERE id = $1", [id]);
  const review = rows[0];
  if (!review || (review.user_id !== user.id && user.role !== "admin")) {
    throw new ApiError(404, "Review not found.");
  }
  await query("DELETE FROM reviews WHERE id = $1", [id]);
  return ok({ removed: true });
});
