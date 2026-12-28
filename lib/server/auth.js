import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "./db";

const TOKEN_TTL = "7d";

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s === "change-me-to-a-long-random-secret") {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET is not configured (or still the placeholder). Set a long random value in the environment.");
    }
    return "dev-only-insecure-secret";
  }
  return s;
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    secret(),
    { expiresIn: TOKEN_TTL }
  );
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, secret());
  } catch {
    return null;
  }
}

/** Strip sensitive/internal fields before sending a user to the client. */
export function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: String(row.email || "").trim().toLowerCase(),
    phone: row.phone || "",
    role: typeof row.role === "string" ? row.role.trim().toLowerCase() : row.role,
  };
}

/** Resolve the Bearer token on a request to a fresh DB user row (or null). */
export async function getAuthUser(req) {
  const header = req.headers.get("authorization") || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  const payload = verifyToken(token);
  if (!payload?.sub) return null;
  const { rows } = await query(
    "SELECT id, name, email, phone, role, is_active FROM users WHERE id = $1",
    [payload.sub]
  );
  const user = rows[0];
  if (!user || !user.is_active) return null;
  return { ...user, role: typeof user.role === "string" ? user.role.trim().toLowerCase() : user.role };
}
