/**
 * Pagination — two strategies, used consistently across the app:
 *
 * OFFSET (admin + staff lists): `?page=1&limit=20`. Simple page numbers
 * with a total count — right for dashboards where an admin jumps to
 * page 3. Response: { pagination: { page, limit, total, totalPages,
 * hasPrev, hasNext } } next to the rows under the endpoint's own key.
 *
 * CURSOR / keyset (customer-facing lists): `?cursor=<opaque>&limit=20`.
 * The cursor encodes the sort keys of the last row returned, so the
 * next page is a single indexed WHERE (created_at, id) < (...) — no
 * OFFSET scan, and new rows arriving at the head never shift pages.
 * Response: { nextCursor, hasMore }.
 */

function intParam(value, fallback) {
  const n = parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

/** Offset params from a request URL. page >= 1, 1 <= limit <= maxLimit. */
export function parseOffsetParams(req, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const { searchParams } = new URL(req.url);
  const page = intParam(searchParams.get("page"), 1);
  const limit = clamp(intParam(searchParams.get("limit"), defaultLimit), 1, maxLimit);
  return { page, limit, offset: (page - 1) * limit };
}

/** Pagination meta block for offset responses. */
export function pageMeta(total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasPrev: page > 1,
    hasNext: page < totalPages,
  };
}

/** Run a COUNT(*) and a LIMIT/OFFSET page query together shape:
 *  caller builds `countSql` (SELECT count(*)::int AS n ...same WHERE...)
 *  and `pageSql` with `LIMIT $x OFFSET $y` appended by them. */
export function offsetResult(rows, total, page, limit) {
  return { rows, pagination: pageMeta(total, page, limit) };
}

/* ------------------------------- cursor ---------------------------------- */

export function encodeCursor(payload) {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

/** Decode a cursor; anything malformed is treated as "no cursor" (first page). */
export function decodeCursor(raw) {
  if (!raw || typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

/** Cursor params from a request URL. Fetches happen with limit+1 rows. */
export function parseCursorParams(req, { defaultLimit = 20, maxLimit = 50 } = {}) {
  const { searchParams } = new URL(req.url);
  const limit = clamp(intParam(searchParams.get("limit"), defaultLimit), 1, maxLimit);
  return { limit, cursor: decodeCursor(searchParams.get("cursor")) };
}

/**
 * Slice a limit+1 fetch into a page + next cursor.
 * makeCursor(row) builds the cursor payload from the LAST kept row.
 */
export function cursorPage(rows, limit, makeCursor) {
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  return {
    rows: pageRows,
    hasMore,
    nextCursor: hasMore && pageRows.length ? encodeCursor(makeCursor(pageRows[pageRows.length - 1])) : null,
  };
}
