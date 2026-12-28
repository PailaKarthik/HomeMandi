-- Two request types reach the admin panel, handled separately:
--   partner_applications  -> restaurant requests (migration 006)
--   delivery_applications -> delivery partner requests (this file)
-- Approving a delivery request upgrades the applicant customer -> delivery.
CREATE TABLE IF NOT EXISTS delivery_applications (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  name        text NOT NULL DEFAULT '',
  phone       text NOT NULL DEFAULT '',
  city        text NOT NULL DEFAULT '',
  vehicle     text NOT NULL DEFAULT '' CHECK (vehicle IN ('','bike','scooter','bicycle','other')),
  note        text NOT NULL DEFAULT '',
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  decided_at  timestamptz
);
CREATE INDEX IF NOT EXISTS delivery_apps_status_idx ON delivery_applications (status, created_at DESC);

-- User complaints ("Report an issue" from the account page).
CREATE TABLE IF NOT EXISTS complaints (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category    text NOT NULL DEFAULT 'other'
              CHECK (category IN ('order','delivery','payment','account','food_quality','other')),
  message     text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 1000),
  status      text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  admin_note  text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS complaints_status_idx ON complaints (status, created_at DESC);
CREATE INDEX IF NOT EXISTS complaints_user_idx ON complaints (user_id, created_at DESC);
