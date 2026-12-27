-- Object-storage media: image bytes live in the bucket, Postgres keeps
-- only a small metadata row (provider + key). `data` is only populated
-- for legacy Postgres-stored uploads.
ALTER TABLE media_assets ALTER COLUMN data DROP NOT NULL;
ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS storage_provider text NOT NULL DEFAULT 'postgres';
ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS storage_key text;
CREATE INDEX IF NOT EXISTS media_assets_key_idx ON media_assets (storage_key);
