import { Pool } from "pg";

/**
 * Postgres pool singleton (survives dev HMR + serverless warm reuse).
 * Connection string comes from DATABASE_URL (Neon in production).
 * Localhost URLs skip SSL; hosted URLs (Neon) require it.
 */
const globalForDb = globalThis.__hmPool;

/**
 * The pg driver warns when a connection string carries `sslmode=require`
 * (deprecated alias semantics). SSL is configured explicitly below, so
 * strip `sslmode`/`uselibpqcompat` from the URL before handing it over.
 */
function stripSslMode(url) {
  try {
    const parsed = new URL(url);
    parsed.searchParams.delete("sslmode");
    parsed.searchParams.delete("uselibpqcompat");
    return parsed.toString();
  } catch {
    return url;
  }
}

function createPool() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const isLocal = /@(localhost|127\.0\.0\.1)(:|\/)/.test(url);
  return new Pool({
    connectionString: stripSslMode(url),
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: process.env.NODE_ENV === "production" ? 5 : 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
}

export const pool = globalForDb || (globalThis.__hmPool = createPool());

export async function query(text, params) {
  if (!pool) {
    throw new Error("DATABASE_URL is not configured. Copy .env.example to .env and set it (see README).");
  }
  return pool.query(text, params);
}

/** Run fn(client) inside a transaction; commits on success, rolls back on throw. */
export async function withTransaction(fn) {
  if (!pool) {
    throw new Error("DATABASE_URL is not configured. Copy .env.example to .env and set it (see README).");
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
