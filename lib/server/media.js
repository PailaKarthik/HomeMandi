import { randomUUID } from "node:crypto";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { query } from "./db";
import { ApiError } from "./http";

/**
 * Image storage — object storage first, Postgres as fallback.
 *
 * With MEDIA_STORAGE=s3 and the S3_* env vars set, image BYTES go to an
 * S3-compatible bucket (AWS S3, Cloudflare R2, MinIO, Supabase Storage…)
 * and Postgres stores only a tiny metadata row — so the database stays
 * small no matter how many banner / restaurant / dish images exist.
 * Without bucket settings (local dev), bytes are stored in Postgres
 * (media_assets.data) so uploads still work with zero extra config.
 *
 * Env:
 *   MEDIA_STORAGE=s3            switch on object storage (default: postgres)
 *   S3_BUCKET                   bucket name
 *   S3_ACCESS_KEY_ID            access key
 *   S3_SECRET_ACCESS_KEY        secret key
 *   S3_REGION                   e.g. ap-south-1 (AWS) or auto (R2)
 *   S3_ENDPOINT                 custom endpoint for R2/MinIO (blank for AWS S3)
 *   S3_PUBLIC_URL               optional public base URL of the bucket
 *                               (e.g. https://pub-xxx.r2.dev) — images are
 *                               then served straight from the bucket/CDN.
 *   MEDIA_MAX_MB                upload size limit in MB (default 5)
 */
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

const EXT_BY_MIME = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export function mediaMaxBytes() {
  const mb = Number(process.env.MEDIA_MAX_MB || 5);
  return (Number.isFinite(mb) && mb > 0 ? mb : 5) * 1024 * 1024;
}

function s3PublicBase() {
  const base = (process.env.S3_PUBLIC_URL || "").trim().replace(/\/+$/, "");
  return base || null;
}

function isS3Configured() {
  return (
    (process.env.MEDIA_STORAGE || "").toLowerCase() === "s3" &&
    Boolean(process.env.S3_BUCKET) &&
    Boolean(process.env.S3_ACCESS_KEY_ID) &&
    Boolean(process.env.S3_SECRET_ACCESS_KEY)
  );
}

let s3Client = null;
function getS3Client() {
  if (s3Client) return s3Client;
  s3Client = new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: (process.env.S3_ENDPOINT || "").trim() || undefined,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    },
    // R2/MinIO style providers do not need checksums on upload/reading.
    forcePathStyle: Boolean((process.env.S3_ENDPOINT || "").trim()),
  });
  return s3Client;
}

/** Validate an uploaded file; returns its bytes. */
async function readImageFile(file) {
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
  return Buffer.from(await file.arrayBuffer());
}

/**
 * Store one uploaded image (object storage when configured, else
 * Postgres). Returns { id, url, mime, size, provider } — `url` is what
 * gets saved on a banner / restaurant / dish row: the public bucket URL
 * when S3_PUBLIC_URL is set, otherwise the app path /api/media/<id>
 * (which streams the bytes from the bucket or Postgres).
 */
export async function storeImage(file, uploadedBy) {
  const buffer = await readImageFile(file);
  const filename = (file.name || "").slice(0, 200);

  if (isS3Configured()) {
    const key = `media/${randomUUID()}.${EXT_BY_MIME[file.type] || "jpg"}`;
    try {
      await getS3Client().send(
        new PutObjectCommand({
          Bucket: process.env.S3_BUCKET,
          Key: key,
          Body: buffer,
          ContentType: file.type,
          CacheControl: "public, max-age=31536000, immutable",
        })
      );
    } catch (err) {
      console.error("[media] object storage upload failed:", err?.message);
      throw new ApiError(502, "Image upload failed — check the object storage (S3_*) settings.");
    }
    const { rows } = await query(
      `INSERT INTO media_assets (data, mime, size, filename, created_by, storage_provider, storage_key)
       VALUES (NULL, $1, $2, $3, $4, 's3', $5) RETURNING id`,
      [file.type, buffer.length, filename, uploadedBy || null, key]
    );
    const pub = s3PublicBase();
    return {
      id: rows[0].id,
      url: pub ? `${pub}/${key}` : `/api/media/${rows[0].id}`,
      mime: file.type,
      size: buffer.length,
      provider: "s3",
    };
  }

  const { rows } = await query(
    `INSERT INTO media_assets (data, mime, size, filename, created_by, storage_provider, storage_key)
     VALUES ($1, $2, $3, $4, $5, 'postgres', NULL) RETURNING id`,
    [buffer, file.type, buffer.length, filename, uploadedBy || null]
  );
  return { id: rows[0].id, url: `/api/media/${rows[0].id}`, mime: file.type, size: buffer.length, provider: "postgres" };
}

/**
 * Fetch one stored image for /api/media/<id>:
 * - postgres rows: { mime, data: Buffer }
 * - s3 rows:       { mime, s3Key } (route streams it from the bucket)
 * Returns null when missing.
 */
export async function getMedia(id) {
  if (!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(id || "")) return null;
  const { rows } = await query(
    "SELECT data, mime, storage_provider, storage_key FROM media_assets WHERE id::text = $1",
    [id]
  );
  const row = rows[0];
  if (!row) return null;
  if (row.storage_provider === "s3" && row.storage_key) {
    return { mime: row.mime, s3Key: row.storage_key };
  }
  return { mime: row.mime, data: row.data };
}

/** Stream one object-storage image as a Buffer (for /api/media/<id>). */
export async function getS3Object(key) {
  const out = await getS3Client().send(
    new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key })
  );
  return Buffer.from(await out.Body.transformToByteArray());
}
