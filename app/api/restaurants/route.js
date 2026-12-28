import { fetchRestaurantsCursorPage } from "@/lib/server/catalog";
import { parseCursorParams } from "@/lib/server/pagination";
import { route, ok } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * Cursor-paginated restaurant list (customer side). Params: q, city,
 * ratingMin, sort (rating|reviews|name|min-order), cursor, limit.
 * Returns { restaurants, nextCursor, hasMore }.
 */
export const GET = route(async (req) => {
  const { searchParams } = new URL(req.url);
  const { limit, cursor } = parseCursorParams(req, { defaultLimit: 20, maxLimit: 50 });
  const page = await fetchRestaurantsCursorPage({
    q: searchParams.get("q") || "",
    city: searchParams.get("city") || "",
    ratingMin: Number(searchParams.get("ratingMin") || 0) || 0,
    sort: searchParams.get("sort") || "rating",
    cursor,
    limit,
  });
  return ok(page);
});
