import { randomUUID } from "node:crypto";
import { CreateBucketCommand, GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { query } from "./db";
import { ApiError } from "./http";

/**
 * Image storage — Neon Object Storage first, Postgres as fallback.
 *
 * Neon Object Storage is S3-compatible and lives in the same Neon project
 * as the database. Its env names (written by `neon env pull` or shown in
 * Console → Connect → Storage tab) are:
 *   AWS_ENDPOINT_URL_S3   e.g. https://br-xxx.storage.c-1.ap-southeast-1.aws.neon.tech
 *   AWS_ACCESS_KEY_ID     nak_live_… (the credential's token_id)
 *   AWS_SECRET_ACCESS_KEY nsk_live_…
 *   AWS_REGION            e.g. ap-southeast-1 (auto-derived from DATABASE_URL when unset)
 *   NEON_STORAGE_BUCKET   bucket name (created on first upload if missing)
 * The generic S3_* names (S3_ENDPOINT, S3_REGION, S3_ACCESS_KEY_ID,
 * S3_SECRET_ACCESS_KEY, S3_BUCKET, S3_PUBLIC_URL) are also accepted, so
 * plain AWS S3 / R2 / MinIO setups keep working.
 *
 * With bucket settings present, image BYTES go to object storage and
 * Postgres stores only a tiny metadata row — the database stays small
 * however many banner / restaurant / dish images exist. Without them,
 * bytes fall back to Postgres (media_assets.data) for local dev.
 *
 * MEDIA_MAX_MB — optional upload size limit in MB (default 5).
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

/** Region from the Neon DB host (ep-xxx.ap-southeast-1.aws.neon.tech), if any. */
function regionFromDatabaseUrl() {
  try {
    const host = new URL(process.env.DATABASE_URL).hostname;
    const m = host.match(/\.([a-z]{2}-[a-z]+-\d)\./);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

/** Resolve object-storage settings from Neon or generic S3 env names. */
function storageConfig() {
  const accessKeyId = (process.env.AWS_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (process.env.AWS_SECRET_ACCESS_KEY || process.env.S3_SECRET_ACCESS_KEY || "").trim();
  const endpoint = (process.env.AWS_ENDPOINT_URL_S3 || process.env.S3_ENDPOINT || "").trim() || undefined;
  const bucket = (process.env.NEON_STORAGE_BUCKET || process.env.S3_BUCKET || "home-mandi-media").trim();
  const region =
    (process.env.AWS_REGION || process.env.S3_REGION || "").trim() || regionFromDatabaseUrl() || "auto";
  const publicBase = (
    process.env.NEON_STORAGE_PUBLIC_URL || process.env.S3_PUBLIC_URL || ""
  ).trim().replace(/\/+$/, "") || null;

  const neonStyleKeys = accessKeyId.startsWith("nak_");
  const enabled =
    Boolean(accessKeyId && secretAccessKey && bucket) &&
    // Neon keys only work against the Neon endpoint; without it there is
    // nowhere valid to send them, so fall back to Postgres with a hint.
    !(neonStyleKeys && !endpoint) &&
    ((process.env.MEDIA_STORAGE || "").toLowerCase() === "s3" || Boolean(endpoint));

  return { enabled, accessKeyId, secretAccessKey, endpoint, bucket, region, publicBase, neonStyleKeys };
}

let s3Client = null;
function getS3Client(cfg) {
  if (s3Client) return s3Client;
  s3Client = new S3Client({
    region: cfg.region,
    endpoint: cfg.endpoint,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
    // Neon Object Storage is path-style ONLY (bucket.host/key is rejected).
    forcePathStyle: true,
    // Neon-recommended: avoid SDK-embedded checksums that some providers reject.
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
  return s3Client;
}

/** Create the bucket on first use (Neon supports CreateBucket). */
let bucketReady = null;
async function ensureBucket(cfg) {
  if (!bucketReady) {
    bucketReady = (async () => {
      const client = getS3Client(cfg);
      try {
        await client.send(new HeadBucketCommand({ Bucket: cfg.bucket }));
      } catch {
        await client.send(new CreateBucketCommand({ Bucket: cfg.bucket }));
      }
    })().catch((err) => {
      bucketReady = null; // allow a retry on the next upload
      throw err;
    });
  }
  return bucketReady;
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
 * Store one uploaded image (Neon Object Storage when configured, else
 * Postgres). Returns { id, url, mime, size, provider } — `url` is what
 * gets saved on a banner / restaurant / dish row: the public bucket URL
 * when a public base URL is set, otherwise /api/media/<id> (which streams
 * the bytes from the bucket or Postgres).
 */
export async function storeImage(file, uploadedBy) {
  const buffer = await readImageFile(file);
  const filename = (file.name || "").slice(0, 200);
  const cfg = storageConfig();

  if (cfg.enabled) {
    const key = `media/${randomUUID()}.${EXT_BY_MIME[file.type] || "jpg"}`;
    try {
      await ensureBucket(cfg);
      await getS3Client(cfg).send(
        new PutObjectCommand({
          Bucket: cfg.bucket,
          Key: key,
          Body: buffer,
          ContentType: file.type,
          CacheControl: "public, max-age=31536000, immutable",
        })
      );
    } catch (err) {
      console.error("[media] object storage upload failed:", err?.message, "| endpoint:", cfg.endpoint || "(none)");
      throw new ApiError(
        502,
        cfg.neonStyleKeys && !cfg.endpoint
          ? "Neon Object Storage endpoint is missing — add AWS_ENDPOINT_URL_S3 to your .env (Neon Console → Connect → Storage tab)."
          : "Image upload to Neon Object Storage failed — check the AWS_*/NEON_STORAGE_* env settings."
      );
    }
    const { rows } = await query(
      `INSERT INTO media_assets (data, mime, size, filename, created_by, storage_provider, storage_key)
       VALUES (NULL, $1, $2, $3, $4, 's3', $5) RETURNING id`,
      [file.type, buffer.length, filename, uploadedBy || null, key]
    );
    return {
      id: rows[0].id,
      url: cfg.publicBase ? `${cfg.publicBase}/${cfg.bucket}/${key}` : `/api/media/${rows[0].id}`,
      mime: file.type,
      size: buffer.length,
      provider: "s3",
    };
  }

  if (cfg.neonStyleKeys && !cfg.endpoint) {
    console.warn(
      "[media] Neon storage keys found but AWS_ENDPOINT_URL_S3 is not set — falling back to Postgres storage. " +
        "Add AWS_ENDPOINT_URL_S3 from Neon Console → Connect → Storage tab to use Neon Object Storage."
    );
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

/** Download one object-storage image as a Buffer (for /api/media/<id>). */
export async function getS3Object(key) {
  const cfg = storageConfig();
  const out = await getS3Client(cfg).send(
    new GetObjectCommand({ Bucket: cfg.bucket, Key: key })
  );
  return Buffer.from(await out.Body.transformToByteArray());
}
