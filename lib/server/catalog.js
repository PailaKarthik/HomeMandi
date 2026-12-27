import { unstable_cache } from "next/cache";
import { query } from "./db";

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
  return {
    id: d.id,
    restaurantId: d.restaurant_id || null,
    restaurantName: d.restaurant_name || "",
    restaurantSlug: d.restaurant_slug || "",
    restaurantCity: d.restaurant_city || "",
    name: d.name,
    desc: d.description,
    price: d.price,
    image: d.image,
    rating: Number(d.rating),
    time: d.time_text,
    tag: d.tag,
    veg: d.veg,
    serves: d.serves,
    isActive: d.is_active ?? true,
    orderCount: Number(d.order_count || 0),
    createdAt: d.created_at || null,
  };
}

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
    "SELECT * FROM menu_items WHERE restaurant_id = $1 AND is_active = true ORDER BY sort_order, name",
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
    `SELECT m.*, r.name AS restaurant_name, r.slug AS restaurant_slug, r.city AS restaurant_city,
            COALESCE(oc.n, 0)::int AS order_count
       FROM menu_items m
       JOIN restaurants r ON r.id = m.restaurant_id
       LEFT JOIN (SELECT menu_item_id, count(*)::int AS n FROM order_items GROUP BY menu_item_id) oc
         ON oc.menu_item_id = m.id
      WHERE r.status = 'approved' AND m.is_active = true
      ORDER BY oc.n DESC NULLS LAST, m.rating DESC`
  );
  return rows.map(mapDish);
}

/** Newest dishes first (true "newly arrived" rail). */
async function fetchNewDishesImpl(limit = 8) {
  const { rows } = await query(
    `SELECT m.*, r.name AS restaurant_name, r.slug AS restaurant_slug, r.city AS restaurant_city,
            COALESCE(oc.n, 0)::int AS order_count
       FROM menu_items m
       JOIN restaurants r ON r.id = m.restaurant_id
       LEFT JOIN (SELECT menu_item_id, count(*)::int AS n FROM order_items GROUP BY menu_item_id) oc
         ON oc.menu_item_id = m.id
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

/** Cached public catalog reads (see CATALOG_TTL above). */
export const fetchRestaurants = withCatalogCache("restaurants", fetchRestaurantsImpl);
export const fetchRestaurantBySlug = withCatalogCache("restaurant-by-slug", fetchRestaurantBySlugImpl);
export const fetchMenuGrouped = withCatalogCache("menu-grouped", fetchMenuGroupedImpl);
export const fetchCoupons = withCatalogCache("coupons", fetchCouponsImpl);
export const fetchAllDishes = withCatalogCache("all-dishes", fetchAllDishesImpl);
export const fetchNewDishes = withCatalogCache("new-dishes", fetchNewDishesImpl);
export const fetchBanners = withCatalogCache("banners", fetchBannersImpl);
