import "./_env.mjs";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import bcrypt from "bcryptjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// lib/data/catalog.js is ESM for Next.js; adapt it for plain Node by evaluating a
// transformed copy (export const -> const) — seed data stays single-sourced.
function loadData() {
  const src = readFileSync(join(root, "lib", "data", "catalog.js"), "utf8")
    .replace(/export const /g, "const ")
    .replace(/export function /g, "function ");
  const factory = new Function(`${src}\nreturn { RESTAURANTS, DISHES, MENU_POOL, OFFERS, getMenuFor };`);
  return factory();
}

const COUPON_RULES = {
  ROYAL20: { discount_type: "percent", discount_value: 20, min_order: 299, max_discount: 150 },
  FAMILYFEAST: { discount_type: "flat", discount_value: 250, min_order: 499, max_discount: null },
  THALIBACK: { discount_type: "percent", discount_value: 10, min_order: 0, max_discount: 100 },
  COASTAL15: { discount_type: "percent", discount_value: 15, min_order: 299, max_discount: null },
  FIRST100: { discount_type: "flat", discount_value: 100, min_order: 499, max_discount: null },
  BIRYANI30: { discount_type: "percent", discount_value: 30, min_order: 199, max_discount: 120 },
  ZERODEP: { discount_type: "flat", discount_value: 99, min_order: 299, max_discount: null },
  STUDENT15: { discount_type: "percent", discount_value: 15, min_order: 199, max_discount: null },
};

const ADMIN = { name: "Home Mandi Admin", email: "admin@homemandi.demo", password: "Admin@123", role: "admin", phone: "9000000001" };
const CUSTOMER = { name: "Demo Customer", email: "customer@homemandi.demo", password: "Customer@123", role: "customer", phone: "9876543210" };
const RIDERS = [
  { name: "Delivery Rider One", email: "rider@homemandi.demo", password: "Rider@123", role: "delivery", phone: "9000000002" },
  { name: "Delivery Rider Two", email: "rider2@homemandi.demo", password: "Rider@123", role: "delivery", phone: "9000000003" },
];

async function upsertUser(client, u) {
  const hash = await bcrypt.hash(u.password, 12);
  const { rows } = await client.query(
    `INSERT INTO users (name, email, password_hash, phone, role)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (email) DO UPDATE SET name=EXCLUDED.name, password_hash=EXCLUDED.password_hash,
       phone=EXCLUDED.phone, role=EXCLUDED.role, is_active=true, updated_at=now()
     RETURNING id`,
    [u.name, u.email.toLowerCase(), hash, u.phone || "", u.role]
  );
  return rows[0].id;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
    process.exit(1);
  }
  const { RESTAURANTS, MENU_POOL, OFFERS, getMenuFor } = loadData();
  const isLocal = /@(localhost|127\.0\.0\.1)(:|\/)/.test(process.env.DATABASE_URL || "");
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const adminId = await upsertUser(client, ADMIN);
    const customerId = await upsertUser(client, CUSTOMER);
    for (const rider of RIDERS) await upsertUser(client, rider);

    let menuCount = 0;
    for (let i = 0; i < RESTAURANTS.length; i += 1) {
      const r = RESTAURANTS[i];
      const ownerEmail = i === 0 ? "owner@homemandi.demo" : `owner${i + 1}@homemandi.demo`;
      const ownerId = await upsertUser(client, {
        name: `${r.name} Owner`,
        email: ownerEmail,
        password: "Owner@123",
        role: "restaurant",
        phone: `900000001${i}`,
      });
      const { rows } = await client.query(
        `INSERT INTO restaurants (owner_id, slug, name, city, area, cuisine, rating, reviews, time_text, min_order, image, tagline, delivery, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'approved')
         ON CONFLICT (slug) DO UPDATE SET owner_id=EXCLUDED.owner_id, name=EXCLUDED.name, city=EXCLUDED.city,
           area=EXCLUDED.area, cuisine=EXCLUDED.cuisine, rating=EXCLUDED.rating, reviews=EXCLUDED.reviews,
           time_text=EXCLUDED.time_text, min_order=EXCLUDED.min_order, image=EXCLUDED.image,
           tagline=EXCLUDED.tagline, delivery=EXCLUDED.delivery, status='approved', updated_at=now()
         RETURNING id`,
        [ownerId, r.slug, r.name, r.city, r.area, r.cuisine, r.rating, r.reviews, r.time, r.minOrder, r.image, r.tagline, r.delivery || ""]
      );
      const restaurantId = rows[0].id;

      const menu = getMenuFor(r);
      const items = [...menu.starters, ...menu.mains, ...menu.extras];
      await client.query("DELETE FROM menu_items WHERE restaurant_id = $1", [restaurantId]);
      let sort = 0;
      for (const item of items) {
        await client.query(
          `INSERT INTO menu_items (restaurant_id, name, description, price, image, rating, time_text, tag, veg, serves, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [restaurantId, item.name, item.desc, item.price, item.image, item.rating, item.time, item.tag, item.veg, item.serves, sort]
        );
        sort += 1;
        menuCount += 1;
      }
    }

    for (const offer of OFFERS) {
      const rule = COUPON_RULES[offer.code] || { discount_type: "percent", discount_value: 10, min_order: 0, max_discount: null };
      await client.query(
        `INSERT INTO coupons (code, title, discount_type, discount_value, min_order, max_discount)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (code) DO UPDATE SET title=EXCLUDED.title, discount_type=EXCLUDED.discount_type,
           discount_value=EXCLUDED.discount_value, min_order=EXCLUDED.min_order, max_discount=EXCLUDED.max_discount, is_active=true`,
        [offer.code, offer.title, rule.discount_type, rule.discount_value, rule.min_order, rule.max_discount]
      );
    }

    await client.query("COMMIT");
    console.log("seed complete:");
    console.log(`  admin     ${ADMIN.email} / ${ADMIN.password}  (id ${adminId})`);
    console.log(`  customer  ${CUSTOMER.email} / ${CUSTOMER.password}  (id ${customerId})`);
    console.log(`  rider     ${RIDERS[0].email} / ${RIDERS[0].password} (+ rider2@homemandi.demo)`);
    console.log(`  owners    owner@homemandi.demo .. owner${RESTAURANTS.length}@homemandi.demo / Owner@123 (one per restaurant)`);
    console.log(`  restaurants ${RESTAURANTS.length} approved · menu items ${menuCount} · coupons ${OFFERS.length}`);
    void MENU_POOL;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("seed failed:", err);
  process.exit(1);
});
