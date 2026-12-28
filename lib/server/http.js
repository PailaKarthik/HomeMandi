import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getAuthUser } from "./auth";

/** Domain error carrying an HTTP status — throw anywhere in a route. */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function ok(data, status = 200) {
  return NextResponse.json(data, { status });
}

/** Map any thrown error to a safe JSON response (never leak internals/stack). */
export function errorResponse(err) {
  if (err instanceof ZodError) {
    const first = err.issues?.[0];
    const message = first ? `${first.path.join(".") || "Input"}: ${first.message}` : "Invalid input";
    return NextResponse.json({ error: message, details: err.issues }, { status: 400 });
  }
  if (err instanceof ApiError) {
    return NextResponse.json(
      err.details ? { error: err.message, details: err.details } : { error: err.message },
      { status: err.status }
    );
  }
  // Postgres constraint codes worth surfacing safely.
  if (err?.code === "23505") {
    return NextResponse.json({ error: "That already exists (duplicate). Please use different details." }, { status: 409 });
  }
  if (err?.code === "23503") {
    return NextResponse.json({ error: "Related record not found." }, { status: 400 });
  }
  if (/DATABASE_URL is not configured/.test(err?.message || "")) {
    return NextResponse.json({ error: "Database is not configured on the server yet." }, { status: 503 });
  }
  console.error("[api] unhandled error:", err);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export async function requireAuth(req) {
  const user = await getAuthUser(req);
  if (!user) throw new ApiError(401, "Please log in to continue.");
  return user;
}

export async function requireRole(req, roles) {
  const user = await requireAuth(req);
  const allowed = roles.map((r) => String(r).trim().toLowerCase());
  const actual = typeof user.role === "string" ? user.role.trim().toLowerCase() : "";
  if (!allowed.includes(actual)) {
    throw new ApiError(403, `This action needs the ${roles.join(" or ")} role.`);
  }
  return user;
}

/** Parse a JSON body; invalid JSON is a client error, not a 500. */
export async function readJson(req) {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "Request body must be valid JSON.");
  }
}

/** Wrap a route handler so thrown errors become JSON responses. */
export function route(handler) {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      return errorResponse(err);
    }
  };
}
