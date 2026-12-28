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

const ADMIN = { name: "Admin", email: "admin@homemandi.demo", password: "Admin@123", role: "admin", phone: "9000000001" };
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
    console.error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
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
    let demoDish = null; // first main of the first restaurant — used for the demo order below
    let firstRestaurantId = null;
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
      if (i === 0) firstRestaurantId = restaurantId;

      const menu = getMenuFor(r);
      const items = [...menu.starters, ...menu.mains, ...menu.extras];
      await client.query("DELETE FROM menu_items WHERE restaurant_id = $1", [restaurantId]);
      let sort = 0;
      for (const item of items) {
        const { rows: inserted } = await client.query(
          `INSERT INTO menu_items (restaurant_id, name, description, price, image, rating, time_text, tag, veg, serves, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
          [restaurantId, item.name, item.desc, item.price, item.image, item.rating, item.time, item.tag, item.veg, item.serves, sort]
        );
        if (i === 0 && item === menu.mains[0]) demoDish = { id: inserted[0].id, name: item.name, price: item.price };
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

    // --- Showcase extras: home banners + one delivered demo order ---
    await client.query("DELETE FROM banners");
    const DEMO_BANNERS = [
      {
        title: "Royal mandi, slow-smoked to order",
        subtitle: "Free delivery over ₹299 · refundable steel thali",
        image_url: "/images/restaurants/royal-mandi-house.webp",
        link_url: "/restaurants/royal-mandi-house",
        sort_order: 1,
      },
      {
        title: "Family feast, built for the table",
        subtitle: "Sharing platters with kebabs, soup, salad & desserts",
        image_url: "/images/menu/family-mandi-platter.webp",
        link_url: "/mandis",
        sort_order: 2,
      },
      {
        title: "From the coast to your door",
        subtitle: "Grilled fish & prawn mandi — fresh today",
        image_url: "/images/menu/seafood-platter.webp",
        link_url: "/offers",
        sort_order: 3,
      },
    ];
    for (const b of DEMO_BANNERS) {
      await client.query(
        "INSERT INTO banners (title, subtitle, image_url, link_url, sort_order) VALUES ($1,$2,$3,$4,$5)",
        [b.title, b.subtitle, b.image_url, b.link_url, b.sort_order]
      );
    }

    if (demoDish && firstRestaurantId) {
      const qty = 2;
      const subtotal = demoDish.price * qty;
      const gst = Math.round(subtotal * 0.05);
      const delivery = subtotal >= 299 ? 0 : 30;
      const deposit = 99;
      const total = subtotal + gst + delivery + deposit;
      const { rows: orderRows } = await client.query(
        `INSERT INTO orders (public_id, customer_id, restaurant_id, status, payment_method, payment_status,
           subtotal, discount, gst, delivery_fee, deposit, total, coupon_code,
           customer_name, customer_phone, address, city, created_at, updated_at)
         VALUES ('HM900001',$1,$2,'delivered','upi','paid',$3,0,$4,$5,$6,$7,NULL,$8,$9,$10,$11, now() - interval '2 days', now() - interval '2 days')
         ON CONFLICT (public_id) DO NOTHING RETURNING id`,
        [customerId, firstRestaurantId, subtotal, gst, delivery, deposit, total, CUSTOMER.name, CUSTOMER.phone, "12 Demo Street, Banjara Hills", "Hyderabad"]
      );
      // Re-seeding recreates menu_items, which SETs NULLs the old demo
      // order's item link — relink the existing order to the fresh dish
      // so the demo customer stays eligible to review this dish.
      const { rows: existingOrder } = await client.query(
        "SELECT id FROM orders WHERE public_id = 'HM900001'"
      );
      const demoOrderId = orderRows[0]?.id || existingOrder[0]?.id;
      if (demoOrderId) {
        await client.query("DELETE FROM order_items WHERE order_id = $1", [demoOrderId]);
        await client.query(
          "INSERT INTO order_items (order_id, menu_item_id, name, price, qty, line_total) VALUES ($1,$2,$3,$4,$5,$6)",
          [demoOrderId, demoDish.id, demoDish.name, demoDish.price, qty, subtotal]
        );
        if (orderRows[0]?.id) {
          await client.query(
            "INSERT INTO notifications (user_id, type, title, body, order_id) VALUES ($1,'order_delivered','Order HM900001: Delivered','Delivered. Enjoy your meal — you can now review the kitchen.',$2)",
            [customerId, demoOrderId]
          );
        }
      }

      // Demo reviews so rating summaries/recommendations are alive out of the box.
      const ayeshaId = await upsertUser(client, { name: "Ayesha R.", email: "ayesha@homemandi.demo", password: "Demo@1234", role: "customer", phone: "9000000041" });
      const mohammedId = await upsertUser(client, { name: "Mohammed F.", email: "mohammed@homemandi.demo", password: "Demo@1234", role: "customer", phone: "9000000042" });
      const demoReviews = [
        [customerId, 5, "The madfoon came out of the clay oven still smoky — saffron rice and daqoos were spot on."],
        [ayeshaId, 5, "Family platter fed ten of us easily. Generous, fragrant, and the thali return took two minutes."],
        [mohammedId, 4, "Rich flavour and honest portions. Would love a spicier daqoos option, otherwise near perfect."],
      ];
      for (const [uid, rating, body] of demoReviews) {
        await client.query(
          `INSERT INTO reviews (restaurant_id, user_id, rating, body, verified_purchase)
           VALUES ($1,$2,$3,$4,true) ON CONFLICT (restaurant_id, user_id) DO NOTHING`,
          [firstRestaurantId, uid, rating, body]
        );
      }

      // More demo kitchen reviews so every kitchen shows a live average.
      const { rows: otherRestaurants } = await client.query(
        "SELECT id FROM restaurants WHERE status = 'approved' AND id <> $1 ORDER BY name LIMIT 10",
        [firstRestaurantId]
      );
      const kitchenReviewTexts = [
        [5, "Food arrived hot and the flavours were proper home-style."],
        [4, "Very good portions. Would order again this week."],
      ];
      const reviewUsers = [customerId, ayeshaId, mohammedId];
      for (let ri = 0; ri < otherRestaurants.length; ri += 1) {
        for (let ui = 0; ui < 2; ui += 1) {
          const [rating, body] = kitchenReviewTexts[(ri + ui) % kitchenReviewTexts.length];
          await client.query(
            `INSERT INTO reviews (restaurant_id, user_id, rating, body, verified_purchase)
             VALUES ($1,$2,$3,$4,true) ON CONFLICT (restaurant_id, user_id) DO NOTHING`,
            [otherRestaurants[ri].id, reviewUsers[(ri + ui) % reviewUsers.length], rating, body]
          );
        }
      }

      // Demo DISH reviews — these drive the live dish ratings in the app.
      const { rows: dishRows } = await client.query(
        `SELECT m.id FROM menu_items m JOIN restaurants r ON r.id = m.restaurant_id
          WHERE r.status = 'approved' AND m.is_active = true
          ORDER BY r.name, m.sort_order LIMIT 16`
      );
      const dishReviewTexts = [
        [5, "This dish was the star of the order — fragrant and generous."],
        [5, "Proper slow-cooked flavour. Tasted just like the photos."],
        [4, "Rich and filling. One of the best things on the menu."],
        [4, "Loved it — fresh, hot, and the quantity was honest."],
      ];
      for (let di = 0; di < dishRows.length; di += 1) {
        const [rating, body] = dishReviewTexts[di % dishReviewTexts.length];
        await client.query(
          `INSERT INTO dish_reviews (menu_item_id, user_id, rating, body, verified_purchase)
           VALUES ($1,$2,$3,$4,true) ON CONFLICT (menu_item_id, user_id) DO NOTHING`,
          [dishRows[di].id, reviewUsers[di % reviewUsers.length], rating, body]
        );
        // a second reviewer on the first few dishes so counts vary
        if (di < 6) {
          const [r2, b2] = dishReviewTexts[(di + 2) % dishReviewTexts.length];
          await client.query(
            `INSERT INTO dish_reviews (menu_item_id, user_id, rating, body, verified_purchase)
             VALUES ($1,$2,$3,$4,true) ON CONFLICT (menu_item_id, user_id) DO NOTHING`,
            [dishRows[di].id, reviewUsers[(di + 1) % reviewUsers.length], r2, b2]
          );
        }
      }

      // Demo delivery-partner request + user complaint so the two new
      // admin queues are alive out of the box.
      await client.query(
        `INSERT INTO delivery_applications
           (user_id, name, email, phone, city, vehicle, note, status,
            address, pincode, areas, licence_number, vehicle_number, availability,
            emergency_name, emergency_phone, experience)
         VALUES ($1,'Ayesha R.','ayesha@homemandi.demo','9000000041','Hyderabad','scooter','Available evenings and weekends in the west zone.','pending',
                 '12-3/4, Road No. 12, Banjara Hills','500034','Banjara Hills, Jubilee Hills, Film Nagar',
                 'TS0120250012345','TS09 AB 4321','Weekdays 5 PM – 10 PM, weekends full day',
                 'Imran R.','9000000042','6 months delivering food in Hyderabad')
         ON CONFLICT (user_id) DO NOTHING`,
        [ayeshaId]
      );
      await client.query(
        `INSERT INTO complaints (user_id, category, message, status)
         SELECT $1,'delivery','Demo complaint: the rider reached 20 minutes late, though the food was hot.','open'
          WHERE NOT EXISTS (SELECT 1 FROM complaints WHERE user_id = $1 AND category = 'delivery')`,
        [mohammedId]
      );
    }

    await client.query("COMMIT");
    console.log("seed complete:");
    console.log(`  admin     ${ADMIN.email} / ${ADMIN.password}  (id ${adminId})`);
    console.log(`  customer  ${CUSTOMER.email} / ${CUSTOMER.password}  (id ${customerId})`);
    console.log(`  rider     ${RIDERS[0].email} / ${RIDERS[0].password} (+ rider2@homemandi.demo)`);
    console.log(`  owners    owner@homemandi.demo .. owner${RESTAURANTS.length}@homemandi.demo / Owner@123 (one per restaurant)`);
    console.log(`  restaurants ${RESTAURANTS.length} approved · menu items ${menuCount} · coupons ${OFFERS.length}`);
    console.log("  banners   3 live · demo order HM900001 delivered · demo kitchen + dish reviews (live ratings)");
    console.log("  demo      1 pending delivery request (ayesha) · 1 open complaint (mohammed) — see admin panel");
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
