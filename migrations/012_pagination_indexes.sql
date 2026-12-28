-- Home Mandi — indexes for paginated lists + trigram search.
-- Offset pages (admin/staff) and keyset cursors (customers) both order by
-- (created_at DESC, id DESC) or a sort key + id; these composite indexes
-- let Postgres answer a page with one index scan instead of sorting the
-- whole table. Trigram indexes speed up the %term% ILIKE searches
-- (which must stay plain ILIKE — wrapping the column in lower() would
-- defeat the index).

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Orders: customer history, kitchen queues, admin all-orders, status queues.
CREATE INDEX IF NOT EXISTS orders_customer_page_idx ON orders (customer_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS orders_restaurant_page_idx ON orders (restaurant_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS orders_status_page_idx ON orders (status, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS order_items_menu_order_idx ON order_items (menu_item_id, order_id);

-- Users / notifications / reviews: newest-first pages.
CREATE INDEX IF NOT EXISTS users_created_idx ON users (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS notifications_user_page_idx ON notifications (user_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS notifications_user_unread_idx ON notifications (user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS reviews_restaurant_page_idx ON reviews (restaurant_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS dish_reviews_dish_page_idx ON dish_reviews (menu_item_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS assignments_rider_page_idx ON delivery_assignments (rider_id, created_at DESC, id DESC);

-- Catalog: approved kitchens by status, dishes by kitchen/price.
CREATE INDEX IF NOT EXISTS restaurants_status_page_idx ON restaurants (status, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS menu_items_restaurant_recent_idx ON menu_items (restaurant_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS menu_items_active_price_idx ON menu_items (is_active, price, id);

-- Text search (ILIKE %term%): trigram GIN on the columns search scans.
CREATE INDEX IF NOT EXISTS restaurants_search_trgm_idx
  ON restaurants USING gin ((name || ' ' || cuisine || ' ' || area || ' ' || city) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS menu_items_search_trgm_idx
  ON menu_items USING gin ((name || ' ' || description || ' ' || tag) gin_trgm_ops);
