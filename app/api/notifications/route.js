import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";
import { parseCursorParams, cursorPage } from "@/lib/server/pagination";

export const dynamic = "force-dynamic";

function shape(n) {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    orderId: n.order_id,
    isRead: n.is_read,
    createdAt: n.created_at,
  };
}

/**
 * Notifications — cursor paginated (newest first). `unread` is the true
 * total unread count (separate indexed count, not the page size).
 * Returns { notifications, unread, nextCursor, hasMore }.
 */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer", "restaurant", "delivery", "admin"]);
  const { limit, cursor } = parseCursorParams(req, { defaultLimit: 20, maxLimit: 50 });

  const where = ["user_id = $1"];
  const params = [user.id];
  if (cursor?.createdAt && cursor?.id) {
    params.push(cursor.createdAt, cursor.id);
    where.push(`(created_at, id) < ($${params.length - 1}, $${params.length})`);
  }
  params.push(limit + 1);

  const [pageRows, countRows] = await Promise.all([
    query(
      `SELECT * FROM notifications WHERE ${where.join(" AND ")} ORDER BY created_at DESC, id DESC LIMIT $${params.length}`,
      params
    ),
    query("SELECT count(*)::int AS n FROM notifications WHERE user_id = $1 AND is_read = false", [user.id]),
  ]);
  const page = cursorPage(pageRows.rows, limit, (r) => ({ createdAt: r.created_at, id: r.id }));
  return ok({
    notifications: page.rows.map(shape),
    unread: countRows.rows[0].n,
    nextCursor: page.nextCursor,
    hasMore: page.hasMore,
  });
});
