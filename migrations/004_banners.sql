-- Home page banners, managed by admins. image_url may be an https URL,
-- an app path (/images/...), or a data: URL from the admin file upload.
CREATE TABLE banners (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title      text NOT NULL,
  subtitle   text NOT NULL DEFAULT '',
  image_url  text NOT NULL,
  link_url   text NOT NULL DEFAULT '',
  sort_order int  NOT NULL DEFAULT 0,
  is_active  boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX banners_active_sort_idx ON banners (is_active, sort_order, created_at);
