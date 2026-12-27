-- Home Mandi — partner (restaurant) applications
-- A logged-in user applies to sell food; an admin reviews the request here
-- and approves it (creates the restaurant, owned by the applicant) or rejects it.

CREATE TABLE IF NOT EXISTS partner_applications (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  restaurant_name text NOT NULL,
  owner_name      text NOT NULL,
  email           text NOT NULL,
  phone           text NOT NULL,
  city            text NOT NULL,
  area            text NOT NULL DEFAULT '',
  cuisine         text NOT NULL DEFAULT '',
  message         text NOT NULL DEFAULT '',
  status          text NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'approved', 'rejected')),
  restaurant_id   uuid REFERENCES restaurants(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  decided_at      timestamptz
);
CREATE INDEX IF NOT EXISTS partner_apps_status_idx ON partner_applications (status, created_at DESC);
CREATE INDEX IF NOT EXISTS partner_apps_user_idx ON partner_applications (user_id, created_at DESC);
