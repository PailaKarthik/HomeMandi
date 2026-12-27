-- Uploaded media (banner images) stored in Postgres itself.
-- Bytes live in `data` (bytea); banners.image_url points at /api/media/<id>.
CREATE TABLE IF NOT EXISTS media_assets (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  data       bytea NOT NULL,
  mime       text NOT NULL,
  size       int NOT NULL,
  filename   text NOT NULL DEFAULT '',
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS media_assets_created_idx ON media_assets (created_at DESC);
