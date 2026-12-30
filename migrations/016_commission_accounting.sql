CREATE TABLE IF NOT EXISTS commission_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  restaurant_pct int NOT NULL CHECK (restaurant_pct BETWEEN 0 AND 100),
  rider_earning int NOT NULL CHECK (rider_earning >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO commission_settings (id, restaurant_pct, rider_earning) VALUES (1, 85, 25) ON CONFLICT DO NOTHING;

-- Nullable: orders placed before this migration have no snapshot and earn no ledger entries.
ALTER TABLE orders
  ADD COLUMN restaurant_pct int CHECK (restaurant_pct BETWEEN 0 AND 100),
  ADD COLUMN restaurant_earning int CHECK (restaurant_earning >= 0),
  ADD COLUMN platform_earning int CHECK (platform_earning >= 0),
  ADD COLUMN rider_earning int CHECK (rider_earning >= 0);

CREATE TABLE IF NOT EXISTS earnings_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  account_type text NOT NULL CHECK (account_type IN ('restaurant','platform','rider')),
  recipient_user_id uuid REFERENCES users(id) ON DELETE RESTRICT,
  amount int NOT NULL CHECK (amount >= 0),
  status text NOT NULL DEFAULT 'payable' CHECK (status IN ('payable','paid')),
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  UNIQUE (order_id, account_type),
  CHECK ((status = 'paid') = (paid_at IS NOT NULL)),
  CHECK (account_type <> 'platform' OR recipient_user_id IS NULL),
  CHECK (account_type <> 'rider' OR recipient_user_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS earnings_recipient_idx ON earnings_ledger (recipient_user_id, account_type, created_at DESC);
