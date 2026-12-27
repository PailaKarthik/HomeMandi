-- Home Mandi — initial schema (Neon/Postgres 14+)
-- Money is integer rupees (matches UI). Timestamps are timestamptz, set by the app/DB defaults.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  phone         text NOT NULL DEFAULT '',
  role          text NOT NULL DEFAULT 'customer'
                CHECK (role IN ('customer','restaurant','delivery','admin')),
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS users_role_idx ON users (role);

CREATE TABLE IF NOT EXISTS restaurants (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id   uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  slug       text NOT NULL UNIQUE,
  name       text NOT NULL,
  city       text NOT NULL,
  area       text NOT NULL DEFAULT '',
  cuisine    text NOT NULL DEFAULT '',
  rating     numeric(3,1) NOT NULL DEFAULT 4.5 CHECK (rating >= 0 AND rating <= 5),
  reviews    int NOT NULL DEFAULT 0 CHECK (reviews >= 0),
  time_text  text NOT NULL DEFAULT '30–40 min',
  min_order  int NOT NULL DEFAULT 199 CHECK (min_order >= 0),
  image      text NOT NULL DEFAULT '/images/placeholder-food.webp',
  tagline    text NOT NULL DEFAULT '',
  delivery   text NOT NULL DEFAULT '',
  status     text NOT NULL DEFAULT 'pending'
             CHECK (status IN ('pending','approved','rejected','suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS restaurants_status_idx ON restaurants (status);
CREATE INDEX IF NOT EXISTS restaurants_owner_idx ON restaurants (owner_id);

CREATE TABLE IF NOT EXISTS menu_items (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name          text NOT NULL,
  description   text NOT NULL DEFAULT '',
  price         int NOT NULL CHECK (price >= 0),
  image         text NOT NULL DEFAULT '/images/placeholder-food.webp',
  rating        numeric(3,1) NOT NULL DEFAULT 4.5,
  time_text     text NOT NULL DEFAULT '30 min',
  tag           text NOT NULL DEFAULT 'Main',
  veg           boolean NOT NULL DEFAULT false,
  serves        text NOT NULL DEFAULT 'Serves 1',
  is_active     boolean NOT NULL DEFAULT true,
  sort_order    int NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS menu_items_restaurant_idx ON menu_items (restaurant_id, is_active, sort_order);

CREATE TABLE IF NOT EXISTS coupons (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code          text NOT NULL UNIQUE,
  title         text NOT NULL DEFAULT '',
  discount_type text NOT NULL CHECK (discount_type IN ('percent','flat')),
  discount_value int NOT NULL CHECK (discount_value >= 0),
  min_order     int NOT NULL DEFAULT 0 CHECK (min_order >= 0),
  max_discount  int,
  is_active     boolean NOT NULL DEFAULT true,
  expires_at    timestamptz,
  usage_limit   int,
  used_count    int NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id       text NOT NULL UNIQUE,
  customer_id     uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  restaurant_id   uuid NOT NULL REFERENCES restaurants(id) ON DELETE RESTRICT,
  status          text NOT NULL DEFAULT 'placed'
                  CHECK (status IN ('placed','confirmed','preparing','ready','picked_up','delivered','cancelled')),
  payment_method  text NOT NULL CHECK (payment_method IN ('upi','card','cod')),
  payment_status  text NOT NULL DEFAULT 'pending'
                  CHECK (payment_status IN ('pending','paid','refunded')),
  subtotal        int NOT NULL CHECK (subtotal >= 0),
  discount        int NOT NULL DEFAULT 0 CHECK (discount >= 0),
  gst             int NOT NULL DEFAULT 0 CHECK (gst >= 0),
  delivery_fee    int NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  deposit         int NOT NULL DEFAULT 0 CHECK (deposit >= 0),
  total           int NOT NULL CHECK (total >= 0),
  coupon_code     text,
  customer_name   text NOT NULL DEFAULT '',
  customer_phone  text NOT NULL DEFAULT '',
  address         text NOT NULL DEFAULT '',
  city            text NOT NULL DEFAULT '',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_customer_idx ON orders (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_restaurant_idx ON orders (restaurant_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id  uuid REFERENCES menu_items(id) ON DELETE SET NULL,
  name          text NOT NULL,
  price         int NOT NULL CHECK (price >= 0),
  qty           int NOT NULL CHECK (qty > 0),
  line_total    int NOT NULL CHECK (line_total >= 0)
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id);

CREATE TABLE IF NOT EXISTS delivery_assignments (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    uuid NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  rider_id    uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status      text NOT NULL DEFAULT 'assigned'
              CHECK (status IN ('assigned','picked_up','delivered','cancelled')),
  picked_at   timestamptz,
  delivered_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS assignments_rider_idx ON delivery_assignments (rider_id, status);
