import { unstable_cache } from "next/cache";
import { query } from "./db";
import { cursorPage } from "./pagination";

/**
 * Catalog reads are cached server-side for 20s (public menu/restaurant/
 * coupon/banner data only — orders, auth, pricing and search always hit
 * the DB live). Repeat navigations then serve in milliseconds instead
 * of waiting on a cross-region DB round-trip per query. Admin edits
 * appear within the TTL.
 */
const CATALOG_TTL = 20;
function withCatalogCache(key, fn) {
  return unstable_cache(fn, ["catalog", key], { revalidate: CATALOG_TTL, tags: ["catalog"] });
}

/**
 * Server-side catalog reads for pages and public APIs. Postgres is the
 * only source of truth — there is no static fallback data. Empty table
 * = empty lists, which pages render as proper empty states.
 */

/** SQL snippet: live review aggregates aliased review_avg / review_count. */
export const REVIEW_AGG_JOIN = `
  LEFT JOIN (
    SELECT restaurant_id, avg(rating)::float AS review_avg, count(*)::int AS review_count
      FROM reviews GROUP BY restaurant_id
  ) ra ON ra.restaurant_id = restaurants.id`;

/**
 * Live dish rating rule (one place, used everywhere a dish is shown):
 * 1) real dish reviews exist → their average + count;
 * 2) else the kitchen's live rating (its own reviews, or its starting
 *    rating) with the kitchen's review count shown as the dish's count
 *    is misleading, so ratingCount stays 0 in that case.
 */
export function liveDishRating(d) {
  const dishCount = Number(d.dra_count || 0);
  if (dishCount > 0) {
    return { rating: Math.round(Number(d.dra_avg) * 10) / 10, ratingCount: dishCount, ratingSource: "dish" };
  }
  const restCount = Number(d.review_count || 0);
  if (restCount > 0) {
    return { rating: Math.round(Number(d.review_avg) * 10) / 10, ratingCount: 0, ratingSource: "kitchen" };
  }
  return { rating: Number(d.rating) || Number(d.restaurant_rating) || 0, ratingCount: 0, ratingSource: "kitchen" };
}

export function mapRestaurant(r) {
  const hasReviews = Number(r.review_count || 0) > 0;
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    city: r.city,
    area: r.area,
    cuisine: r.cuisine,
    rating: hasReviews ? Math.round(Number(r.review_avg) * 10) / 10 : Number(r.rating),
    reviews: hasReviews ? Number(r.review_count) : r.reviews,
    time: r.time_text,
    minOrder: r.min_order,
    image: r.image,
    tagline: r.tagline,
    delivery: r.delivery || "",
    status: r.status,
    ownerId: r.owner_id || null,
  };
}

export function slugifyRestaurantName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "kitchen";
}

/** First free restaurant slug for a name: base, base-2, base-3, … */
export async function uniqueRestaurantSlug(name) {
  const base = slugifyRestaurantName(name);
  let slug = base;
  for (let n = 2; n <= 50; n += 1) {
    const { rows } = await query("SELECT 1 FROM restaurants WHERE slug = $1", [slug]);
    if (!rows[0]) break;
    slug = `${base}-${n}`;
  }
  return slug;
}

export function mapAddress(a) {
  return {
    id: a.id,
    label: a.label,
    name: a.name,
    phone: a.phone,
    addressLine: a.address_line,
    landmark: a.landmark || "",
    city: a.city,
    pincode: a.pincode || "",
    isDefault: !!a.is_default,
    createdAt: a.created_at || null,
  };
}

export function mapCoupon(c) {
  return {
    id: c.id, code: c.code, title: c.title,
    discountType: c.discount_type, discountValue: c.discount_value,
    minOrder: c.min_order, maxDiscount: c.max_discount,
    isActive: c.is_active, expiresAt: c.expires_at,
    usageLimit: c.usage_limit, usedCount: c.used_count,
  };
}

export function mapDish(d) {
  const live = liveDishRating(d);
  return {
    id: d.id,
    restaurantId: d.restaurant_id || null,
    restaurantName: d.restaurant_name || "",
    restaurantSlug: d.restaurant_slug || "",
    restaurantCity: d.restaurant_city || "",
    restaurantArea: d.restaurant_area || "",
    restaurantCuisine: d.restaurant_cuisine || "",
    restaurantImage: d.restaurant_image || "",
    restaurantTime: d.restaurant_time || "",
    restaurantMinOrder: d.restaurant_min_order != null ? Number(d.restaurant_min_order) : null,
    restaurantDelivery: d.restaurant_delivery || "",
    restaurantRating: d.review_count > 0 ? Math.round(Number(d.review_avg) * 10) / 10 : Number(d.restaurant_rating) || 0,
    restaurantReviews: d.review_count > 0 ? Number(d.review_count) : Number(d.restaurant_reviews_col || 0),
    name: d.name,
    desc: d.description,
    price: d.price,
    image: d.image,
    rating: live.rating,
    ratingCount: live.ratingCount,
    ratingSource: live.ratingSource,
    time: d.time_text,
    tag: d.tag,
    veg: d.veg,
    serves: d.serves,
    isActive: d.is_active ?? true,
    orderCount: Number(d.order_count || 0),
    createdAt: d.created_at || null,
  };
}

/**
 * Shared SELECT for dish queries: kitchen fields + live kitchen rating
 * (ra2.review_avg/review_count) + live dish rating (dra.dra_avg/dra_count)
 * + order count (oc.n → order_count). Callers append WHERE/ORDER BY only.
 */
export const DISH_WITH_RATINGS_SELECT = `
  SELECT m.*, r.name AS restaurant_name, r.slug AS restaurant_slug, r.city AS restaurant_city,
         r.area AS restaurant_area, r.cuisine AS restaurant_cuisine, r.image AS restaurant_image,
         r.time_text AS restaurant_time, r.min_order AS restaurant_min_order,
         r.delivery AS restaurant_delivery, r.rating AS restaurant_rating,
         r.reviews AS restaurant_reviews_col,
         ra2.review_avg, ra2.review_count, dra.dra_avg, dra.dra_count,
         COALESCE(oc.n, 0)::int AS order_count
    FROM menu_items m
    JOIN restaurants r ON r.id = m.restaurant_id
    LEFT JOIN (
      SELECT restaurant_id, avg(rating)::float AS review_avg, count(*)::int AS review_count
        FROM reviews GROUP BY restaurant_id
    ) ra2 ON ra2.restaurant_id = r.id
    LEFT JOIN (
      SELECT menu_item_id, avg(rating)::float AS dra_avg, count(*)::int AS dra_count
        FROM dish_reviews GROUP BY menu_item_id
    ) dra ON dra.menu_item_id = m.id
    LEFT JOIN (
      SELECT menu_item_id, count(*)::int AS n FROM order_items GROUP BY menu_item_id
    ) oc ON oc.menu_item_id = m.id`;

async function fetchRestaurantsImpl() {
  const { rows } = await query(
    `SELECT restaurants.*, ra.review_avg, ra.review_count
       FROM restaurants ${REVIEW_AGG_JOIN}
      WHERE restaurants.status = 'approved'
      ORDER BY COALESCE(ra.review_avg, restaurants.rating) DESC, restaurants.reviews DESC`
  );
  return rows.map(mapRestaurant);
}

async function fetchRestaurantBySlugImpl(slug) {
  const { rows } = await query(
    `SELECT restaurants.*, ra.review_avg, ra.review_count
       FROM restaurants ${REVIEW_AGG_JOIN}
      WHERE restaurants.slug = $1 AND restaurants.status = 'approved'`,
    [slug]
  );
  if (!rows[0]) return null;
  const restaurant = mapRestaurant(rows[0]);
  const menu = await fetchMenuGroupedImpl(restaurant.id);
  return { restaurant, menu };
}

async function fetchMenuGroupedImpl(restaurantId) {
  const { rows } = await query(
    `${DISH_WITH_RATINGS_SELECT}
      WHERE m.restaurant_id = $1 AND m.is_active = true
      ORDER BY m.sort_order, m.name`,
    [restaurantId]
  );
  const dishes = rows.map(mapDish);
  const starters = dishes.filter((d) => d.tag === "Starter");
  const mains = dishes.filter((d) => ["Main", "Veg main", "Bestseller", "Slow-cooked", "For the family", "Signature", "Chef special"].includes(d.tag) || !["Starter", "Drink", "Veg", "Sides"].includes(d.tag));
  const used = new Set([...starters, ...mains].map((d) => d.id));
  const extras = dishes.filter((d) => !used.has(d.id));
  return { starters, mains, extras };
}

async function fetchCouponsImpl() {
  const { rows } = await query(
    "SELECT * FROM coupons WHERE is_active = true ORDER BY created_at ASC"
  );
  return rows.map((c) => ({
    code: c.code,
    title: c.title,
    desc: c.min_order > 0 ? `Valid on orders above ₹${c.min_order}.` : "Valid on all orders.",
    value: c.discount_type === "percent" ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`,
    note: c.max_discount ? `Up to ₹${c.max_discount} off` : "One code per order",
  }));
}

async function fetchAllDishesImpl() {
  const { rows } = await query(
    `${DISH_WITH_RATINGS_SELECT}
      WHERE r.status = 'approved' AND m.is_active = true
      ORDER BY oc.n DESC NULLS LAST, COALESCE(dra.dra_avg, ra2.review_avg, m.rating) DESC`
  );
  return rows.map(mapDish);
}

/** Newest dishes first (true "newly arrived" rail). */
async function fetchNewDishesImpl(limit = 8) {
  const { rows } = await query(
    `${DISH_WITH_RATINGS_SELECT}
      WHERE r.status = 'approved' AND m.is_active = true
      ORDER BY m.created_at DESC
      LIMIT $1`,
    [limit]
  );
  return rows.map(mapDish);
}

export function mapBanner(b) {
  return {
    id: b.id,
    title: b.title,
    subtitle: b.subtitle || "",
    imageUrl: b.image_url,
    linkUrl: b.link_url || "",
    sortOrder: b.sort_order,
    isActive: b.is_active,
    createdAt: b.created_at,
  };
}

async function fetchBannersImpl() {
  const { rows } = await query(
    "SELECT * FROM banners WHERE is_active = true ORDER BY sort_order ASC, created_at ASC"
  );
  return rows.map(mapBanner);
}

/* ------------------------------------------------------------------ */
/* Cursor (keyset) pages for the customer-facing catalog lists.        */
/* One implementation shared by the API routes and the server pages'   */
/* first paint, so explorer "Load more" continues exactly where the    */
/* server-rendered first page stopped.                                 */
/* ------------------------------------------------------------------ */

/** Unrounded live dish rating (cursor key): dra > kitchen reviews > starting rating. */
function rawDishRating(d) {
  const v = d.dra_avg ?? d.review_avg ?? d.rating ?? d.restaurant_rating;
  return v === null || v === undefined ? 0 : Number(v);
}

const LIVE_RATING_EXPR = "COALESCE(dra.dra_avg, ra2.review_avg, m.rating)";

/**
 * One cursor page of dishes. opts: { q, veg: 'all'|'veg'|'nonveg',
 * minPrice, maxPrice, ratingMin, city, sort:
 * 'popular'|'rating'|'price_low'|'price_high', cursor, limit }.
 */
export async function fetchDishesCursorPage(opts = {}) {
  const {
    q = "", veg = "all", minPrice = 0, maxPrice = 0, ratingMin = 0,
    city = "", sort = "popular", cursor = null, limit = 24,
  } = opts;

  const where = ["r.status = 'approved'", "m.is_active = true"];
  const params = [];
  if (q.trim()) {
    params.push(`%${q.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    where.push(`((m.name || ' ' || m.description || ' ' || m.tag) ILIKE $${params.length} OR r.name ILIKE $${params.length})`);
  }
  if (veg === "veg") where.push("m.veg = true");
  if (veg === "nonveg") where.push("m.veg = false");
  if (minPrice > 0) { params.push(minPrice); where.push(`m.price >= $${params.length}`); }
  if (maxPrice > 0) { params.push(maxPrice); where.push(`m.price <= $${params.length}`); }
  if (ratingMin > 0) { params.push(ratingMin); where.push(`${LIVE_RATING_EXPR} >= $${params.length}`); }
  if (city) { params.push(city); where.push(`r.city = $${params.length}`); }

  let orderBy;
  let makeCursor;
  if (sort === "rating") {
    orderBy = `${LIVE_RATING_EXPR} DESC, m.id DESC`;
    makeCursor = (d) => ({ s: "rating", r: rawDishRating(d), id: d.id });
    if (cursor?.s === "rating") {
      params.push(cursor.r, cursor.id);
      where.push(`(${LIVE_RATING_EXPR}, m.id) < ($${params.length - 1}, $${params.length})`);
    }
  } else if (sort === "price_low") {
    orderBy = "m.price ASC, m.id ASC";
    makeCursor = (d) => ({ s: "price_low", p: d.price, id: d.id });
    if (cursor?.s === "price_low") {
      params.push(cursor.p, cursor.id);
      where.push(`(m.price, m.id) > ($${params.length - 1}, $${params.length})`);
    }
  } else if (sort === "price_high") {
    orderBy = "m.price DESC, m.id DESC";
    makeCursor = (d) => ({ s: "price_high", p: d.price, id: d.id });
    if (cursor?.s === "price_high") {
      params.push(cursor.p, cursor.id);
      where.push(`(m.price, m.id) < ($${params.length - 1}, $${params.length})`);
    }
  } else {
    // popular: most-ordered first, then live rating
    orderBy = `COALESCE(oc.n, 0) DESC, ${LIVE_RATING_EXPR} DESC, m.id DESC`;
    makeCursor = (d) => ({ s: "popular", n: Number(d.order_count || 0), r: rawDishRating(d), id: d.id });
    if (cursor?.s === "popular") {
      params.push(cursor.n, cursor.r, cursor.id);
      where.push(`(COALESCE(oc.n, 0), ${LIVE_RATING_EXPR}, m.id) < ($${params.length - 2}, $${params.length - 1}, $${params.length})`);
    }
  }

  params.push(limit + 1);
  const { rows } = await query(
    `${DISH_WITH_RATINGS_SELECT}
      WHERE ${where.join(" AND ")}
      ORDER BY ${orderBy}
      LIMIT $${params.length}`,
    params
  );
  const page = cursorPage(rows, limit, makeCursor);
  return { dishes: page.rows.map(mapDish), nextCursor: page.nextCursor, hasMore: page.hasMore };
}

/** Distinct approved-kitchen cities (small cached list for filter dropdowns). */
async function fetchRestaurantCitiesImpl() {
  const { rows } = await query(
    "SELECT DISTINCT city FROM restaurants WHERE status = 'approved' AND city <> '' ORDER BY city"
  );
  return rows.map((r) => r.city);
}
export const fetchRestaurantCities = withCatalogCache("restaurant-cities", fetchRestaurantCitiesImpl);

const LIVE_REST_RATING = "COALESCE(ra.review_avg, restaurants.rating)";
const LIVE_REST_REVIEWS = "CASE WHEN ra.review_count > 0 THEN ra.review_count ELSE restaurants.reviews END";

function rawRestRating(r) {
  const v = Number(r.review_count || 0) > 0 ? r.review_avg : r.rating;
  return v === null || v === undefined ? 0 : Number(v);
}
function rawRestReviews(r) {
  return Number(r.review_count || 0) > 0 ? Number(r.review_count) : Number(r.reviews || 0);
}

/**
 * One cursor page of restaurants. opts: { q, city, ratingMin,
 * sort: 'rating'|'reviews'|'name'|'min-order', cursor, limit }.
 */
export async function fetchRestaurantsCursorPage(opts = {}) {
  const { q = "", city = "", ratingMin = 0, sort = "rating", cursor = null, limit = 20 } = opts;

  const where = ["restaurants.status = 'approved'"];
  const params = [];
  if (q.trim()) {
    params.push(`%${q.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    where.push(`(restaurants.name || ' ' || restaurants.cuisine || ' ' || restaurants.area || ' ' || restaurants.city) ILIKE $${params.length}`);
  }
  if (city) { params.push(city); where.push(`restaurants.city = $${params.length}`); }
  if (ratingMin > 0) { params.push(ratingMin); where.push(`${LIVE_REST_RATING} >= $${params.length}`); }

  let orderBy;
  let makeCursor;
  if (sort === "reviews") {
    orderBy = `${LIVE_REST_REVIEWS} DESC, ${LIVE_REST_RATING} DESC, restaurants.id DESC`;
    makeCursor = (r) => ({ s: "reviews", v: rawRestReviews(r), r: rawRestRating(r), id: r.id });
    if (cursor?.s === "reviews") {
      params.push(cursor.v, cursor.r, cursor.id);
      where.push(`(${LIVE_REST_REVIEWS}, ${LIVE_REST_RATING}, restaurants.id) < ($${params.length - 2}, $${params.length - 1}, $${params.length})`);
    }
  } else if (sort === "name") {
    orderBy = "lower(restaurants.name) ASC, restaurants.id ASC";
    makeCursor = (r) => ({ s: "name", n: r.name, id: r.id });
    if (cursor?.s === "name") {
      params.push(cursor.n, cursor.id);
      where.push(`(lower(restaurants.name), restaurants.id) > (lower($${params.length - 1}), $${params.length})`);
    }
  } else if (sort === "min-order") {
    orderBy = "restaurants.min_order ASC, restaurants.id ASC";
    makeCursor = (r) => ({ s: "min-order", m: r.min_order, id: r.id });
    if (cursor?.s === "min-order") {
      params.push(cursor.m, cursor.id);
      where.push(`(restaurants.min_order, restaurants.id) > ($${params.length - 1}, $${params.length})`);
    }
  } else {
    orderBy = `${LIVE_REST_RATING} DESC, ${LIVE_REST_REVIEWS} DESC, restaurants.id DESC`;
    makeCursor = (r) => ({ s: "rating", r: rawRestRating(r), v: rawRestReviews(r), id: r.id });
    if (cursor?.s === "rating") {
      params.push(cursor.r, cursor.v, cursor.id);
      where.push(`(${LIVE_REST_RATING}, ${LIVE_REST_REVIEWS}, restaurants.id) < ($${params.length - 2}, $${params.length - 1}, $${params.length})`);
    }
  }

  params.push(limit + 1);
  const { rows } = await query(
    `SELECT restaurants.*, ra.review_avg, ra.review_count
       FROM restaurants ${REVIEW_AGG_JOIN}
      WHERE ${where.join(" AND ")}
      ORDER BY ${orderBy}
      LIMIT $${params.length}`,
    params
  );
  const page = cursorPage(rows, limit, makeCursor);
  return { restaurants: page.rows.map(mapRestaurant), nextCursor: page.nextCursor, hasMore: page.hasMore };
}

/** Home rails fetch only what they render (LIMIT in SQL, not slice in JS). */
async function fetchPopularDishesImpl(limit) {
  const { rows } = await query(
    `${DISH_WITH_RATINGS_SELECT}
      WHERE r.status = 'approved' AND m.is_active = true
      ORDER BY COALESCE(oc.n, 0) DESC, ${LIVE_RATING_EXPR} DESC, m.id DESC
      LIMIT $1`,
    [limit]
  );
  return rows.map(mapDish);
}

async function fetchMostRatedDishesImpl(limit) {
  const { rows } = await query(
    `${DISH_WITH_RATINGS_SELECT}
      WHERE r.status = 'approved' AND m.is_active = true
      ORDER BY ${LIVE_RATING_EXPR} DESC, COALESCE(oc.n, 0) DESC, m.id DESC
      LIMIT $1`,
    [limit]
  );
  return rows.map(mapDish);
}

/** Cached public catalog reads (see CATALOG_TTL above). */
export const fetchRestaurants = withCatalogCache("restaurants", fetchRestaurantsImpl);
export const fetchRestaurantBySlug = withCatalogCache("restaurant-by-slug", fetchRestaurantBySlugImpl);
export const fetchMenuGrouped = withCatalogCache("menu-grouped", fetchMenuGroupedImpl);
export const fetchCoupons = withCatalogCache("coupons", fetchCouponsImpl);
export const fetchAllDishes = withCatalogCache("all-dishes", fetchAllDishesImpl);
export const fetchNewDishes = withCatalogCache("new-dishes", fetchNewDishesImpl);
export const fetchBanners = withCatalogCache("banners", fetchBannersImpl);
export const fetchPopularDishes = (limit = 10) => withCatalogCache(`popular-dishes-${limit}`, () => fetchPopularDishesImpl(limit))();
export const fetchMostRatedDishes = (limit = 10) => withCatalogCache(`most-rated-dishes-${limit}`, () => fetchMostRatedDishesImpl(limit))();
