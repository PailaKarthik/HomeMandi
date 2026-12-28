import { fetchDishesCursorPage } from "@/lib/server/catalog";
import { parseCursorParams } from "@/lib/server/pagination";
import { route, ok } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * Cursor-paginated dish list (customer side). Params: q, veg (all|veg|
 * nonveg, or legacy veg=true), minPrice, maxPrice, ratingMin, city,
 * sort (popular|rating|price_low|price_high), cursor, limit.
 * Returns { dishes, nextCursor, hasMore }.
 */
export const GET = route(async (req) => {
  const { searchParams } = new URL(req.url);
  const { limit, cursor } = parseCursorParams(req, { defaultLimit: 24, maxLimit: 50 });
  const vegParam = searchParams.get("veg");
  const page = await fetchDishesCursorPage({
    q: searchParams.get("q") || "",
    veg: vegParam === "true" ? "veg" : vegParam === "false" ? "nonveg" : ["veg", "nonveg"].includes(vegParam) ? vegParam : "all",
    minPrice: Number(searchParams.get("minPrice") || 0) || 0,
    maxPrice: Number(searchParams.get("maxPrice") || searchParams.get("maxprice") || 0) || 0,
    ratingMin: Number(searchParams.get("ratingMin") || 0) || 0,
    city: searchParams.get("city") || "",
    sort: searchParams.get("sort") || "popular",
    cursor,
    limit,
  });
  return ok(page);
});
