-- Home Mandi — fuller application details (admin verifies from these).
-- All new columns default to '' so existing applications stay valid.

-- Restaurant requests: full address, timings, licences, contact extras.
ALTER TABLE partner_applications
  ADD COLUMN IF NOT EXISTS address          text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pincode          text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS alternate_phone  text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS opening_time     text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS closing_time     text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS delivery_time    text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS min_order        int  NOT NULL DEFAULT 199,
  ADD COLUMN IF NOT EXISTS experience       text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS fssai_number     text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS gst_number       text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS website          text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS instagram        text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS image            text NOT NULL DEFAULT '';

-- Delivery requests: address, licence/vehicle numbers, availability, emergency contact.
ALTER TABLE delivery_applications
  ADD COLUMN IF NOT EXISTS email            text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS address          text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pincode          text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS areas            text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS licence_number   text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS vehicle_number   text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS availability     text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS emergency_name   text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS emergency_phone  text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS experience       text NOT NULL DEFAULT '';
