import { query } from "./db";
import { RESTAURANTS as STATIC_RESTAURANTS, ALL_DISHES as STATIC_DISHES, OFFERS as STATIC_OFFERS, getMenuFor as staticMenuFor } from "../data/catalog";

/**
 * Server-side data for pages: Postgres first, static demo data as a
 * graceful fallback when DATABASE_URL is unset/unreachable (so public
 * pages never hard-fail just because the DB is down). Authenticated
 * flows go through the API routes, which require the DB.
 */

export function mapRestaurant(r) {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    city: r.city,
    area: r.area,
    cuisine: r.cuisine,
    rating: Number(r.rating),
    reviews: r.reviews,
    time: r.time_text,
    minOrder: r.min_order,
    image: r.image,
    tagline: r.tagline,
    delivery: r.delivery || "",
    status: r.status,
    ownerId: r.owner_id || null,
  };
}

export function mapDish(d) {
  return {
    id: d.id,
    restaurantId: d.restaurant_id || null,
    restaurantName: d.restaurant_name || "",
    restaurantSlug: d.restaurant_slug || "",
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
  };
}

async function withFallback(fn, fallback) {
  try {
    return await fn();
  } catch (err) {
    console.warn("[catalog] DB unavailable, using static fallback data:", err.message);
    return fallback();
  }
}

export async function fetchRestaurants() {
  return withFallback(async () => {
    const { rows } = await query(
      "SELECT * FROM restaurants WHERE status = 'approved' ORDER BY rating DESC, reviews DESC"
    );
    return rows.map(mapRestaurant);
  }, () => STATIC_RESTAURANTS);
}

export async function fetchRestaurantBySlug(slug) {
  return withFallback(async () => {
    const { rows } = await query("SELECT * FROM restaurants WHERE slug = $1 AND status = 'approved'", [slug]);
    if (!rows[0]) return null;
    const restaurant = mapRestaurant(rows[0]);
    const menu = await fetchMenuGrouped(restaurant.id);
    return { restaurant, menu };
  }, () => {
    const restaurant = STATIC_RESTAURANTS.find((r) => r.slug === slug);
    if (!restaurant) return null;
    const menu = staticMenuFor(restaurant);
    const withRestaurant = (arr) => arr.map((d) => ({ ...d, restaurantId: null, restaurantName: restaurant.name, restaurantSlug: restaurant.slug }));
    return {
      restaurant,
      menu: { starters: withRestaurant(menu.starters), mains: withRestaurant(menu.mains), extras: withRestaurant(menu.extras) },
    };
  });
}

export async function fetchMenuGrouped(restaurantId) {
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

export async function fetchCoupons() {
  return withFallback(async () => {
    const { rows } = await query(
      "SELECT * FROM coupons WHERE is_active = true ORDER BY created_at ASC"
    );
    return rows.map((c) => ({
      code: c.code,
      title: c.title,
      desc: c.min_order > 0 ? `Valid on orders above ₹${c.min_order}.` : "Valid on all orders.",
      value: c.discount_type === "percent" ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`,
      note: `Demo code${c.max_discount ? ` · up to ₹${c.max_discount}` : ""}`,
    }));
  }, () => STATIC_OFFERS);
}

export async function fetchAllDishes() {
  return withFallback(async () => {
    const { rows } = await query(
      `SELECT m.*, r.name AS restaurant_name, r.slug AS restaurant_slug
         FROM menu_items m JOIN restaurants r ON r.id = m.restaurant_id
        WHERE r.status = 'approved' AND m.is_active = true
        ORDER BY m.rating DESC`
    );
    return rows.map(mapDish);
  }, () => STATIC_DISHES.map((d) => ({ ...d, restaurantId: null, restaurantName: "", restaurantSlug: "" })));
}
