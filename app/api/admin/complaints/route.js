import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";
import { parseOffsetParams, pageMeta } from "@/lib/server/pagination";

export const dynamic = "force-dynamic";

/**
 * User complaints — offset paginated for the admin queue.
 * Params: ?page=&limit=&status=open|resolved (omit/all = all).
 * Returns the page slice, { pagination } (filtered total) and
 * { counts } { open, resolved, total } for the filter labels.
 */
export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { page, limit, offset } = parseOffsetParams(req, { defaultLimit: 20, maxLimit: 100 });
  const { searchParams } = new URL(req.url);
  const status = ["open", "resolved"].includes(searchParams.get("status")) ? searchParams.get("status") : null;

  const whereSql = status ? "WHERE c.status = $1" : "";
  const params = status ? [status] : [];

  const [countRes, pageRes, statusRes] = await Promise.all([
    query(`SELECT count(*)::int AS n FROM complaints c ${whereSql}`, params),
    query(
      `SELECT c.*, u.name AS user_name, u.email AS user_email, u.role AS user_role
         FROM complaints c
         JOIN users u ON u.id = c.user_id
         ${whereSql}
        ORDER BY CASE c.status WHEN 'open' THEN 0 ELSE 1 END, c.created_at DESC, c.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    ),
    query("SELECT status, count(*)::int AS n FROM complaints GROUP BY status"),
  ]);
  const counts = { open: 0, resolved: 0, total: 0 };
  for (const r of statusRes.rows) { counts[r.status] = r.n; counts.total += r.n; }

  return ok({
    pagination: pageMeta(countRes.rows[0].n, page, limit),
    counts,
    complaints: pageRes.rows.map((c) => ({
      id: c.id,
      userId: c.user_id,
      userName: c.user_name,
      userEmail: c.user_email,
      userRole: c.user_role,
      category: c.category,
      message: c.message,
      status: c.status,
      adminNote: c.admin_note || "",
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    })),
  });
});
