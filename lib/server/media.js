import { query } from "./db";
import { ApiError } from "./http";

/**
 * Image storage in Postgres (Neon): uploaded images are stored as bytes
 * in the `media_assets` table and served by GET /api/media/<id>.
 * Storage config comes from the environment:
 *   DATABASE_URL   — the Postgres connection (already required by the app)
 *   MEDIA_MAX_MB   — optional upload size limit in MB (default 5)
 * No separate bucket keys are needed.
 */
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export function mediaMaxBytes() {
  const mb = Number(process.env.MEDIA_MAX_MB || 5);
  return (Number.isFinite(mb) && mb > 0 ? mb : 5) * 1024 * 1024;
}

/** Store one uploaded image file; returns { id, url, mime, size }. */
export async function storeImage(file, uploadedBy) {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new ApiError(400, "Choose an image file to upload.");
  }
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    throw new ApiError(400, "Only image files are allowed (jpg, png, webp, gif or avif).");
  }
  const max = mediaMaxBytes();
  if (file.size > max) {
    throw new ApiError(400, `Image must be under ${Math.round(max / 1024 / 1024)}MB.`);
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const { rows } = await query(
    `INSERT INTO media_assets (data, mime, size, filename, created_by)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [buffer, file.type, buffer.length, (file.name || "").slice(0, 200), uploadedBy || null]
  );
  return { id: rows[0].id, url: `/api/media/${rows[0].id}`, mime: file.type, size: buffer.length };
}

/** Fetch one stored image (bytes + mime), or null when missing. */
export async function getMedia(id) {
  if (!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(id || "")) return null;
  const { rows } = await query("SELECT data, mime FROM media_assets WHERE id::text = $1", [id]);
  return rows[0] || null;
}
