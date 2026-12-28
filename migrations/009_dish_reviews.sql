-- Dish (mandi) reviews: one per customer per dish, only after a delivered
-- order containing that dish (enforced in the API). Dish ratings shown in
-- the app are computed live from these rows (avg + count); the older
-- menu_items.rating column is only the starting value before any review.
CREATE TABLE IF NOT EXISTS dish_reviews (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_item_id      uuid NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating            int  NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body              text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 500),
  verified_purchase boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (menu_item_id, user_id)
);
CREATE INDEX IF NOT EXISTS dish_reviews_item_idx ON dish_reviews (menu_item_id, created_at DESC);
CREATE INDEX IF NOT EXISTS dish_reviews_user_idx ON dish_reviews (user_id);

-- Fast paths for the live rating aggregates used across the catalog.
CREATE INDEX IF NOT EXISTS menu_items_active_rating_idx ON menu_items (is_active, rating DESC);
CREATE INDEX IF NOT EXISTS reviews_rating_idx ON reviews (restaurant_id, rating);
