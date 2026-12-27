-- Home Mandi — saved delivery addresses (per customer)
-- One row per saved address; orders keep their own snapshot, so editing
-- or deleting an address never changes past orders.

CREATE TABLE IF NOT EXISTS addresses (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label        text NOT NULL DEFAULT 'Home' CHECK (label IN ('Home', 'Work', 'Other')),
  name         text NOT NULL,
  phone        text NOT NULL,
  address_line text NOT NULL,
  landmark     text NOT NULL DEFAULT '',
  city         text NOT NULL,
  pincode      text NOT NULL DEFAULT '',
  is_default   boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS addresses_user_idx ON addresses (user_id, is_default DESC, created_at ASC);
