import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";
import { parseOffsetParams, pageMeta } from "@/lib/server/pagination";
import { normalizeRole } from "@/lib/domain/roles";

export const dynamic = "force-dynamic";

/**
 * All users — offset paginated. Params: ?page=&limit=&role=<role>&q=<name/email>.
 * Returns the page slice plus { pagination } with the filtered total.
 */
export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { page, limit, offset } = parseOffsetParams(req, { defaultLimit: 20, maxLimit: 100 });
  const { searchParams } = new URL(req.url);

  const where = [];
  const params = [];
  const role = normalizeRole(searchParams.get("role"));
  if (role) { params.push(role); where.push(`role = $${params.length}`); }
  const q = (searchParams.get("q") || "").trim();
  if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length})`); }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [countRes, pageRes] = await Promise.all([
    query(`SELECT count(*)::int AS n FROM users ${whereSql}`, params),
    query(
      `SELECT id, name, email, phone, role, is_active, created_at FROM users ${whereSql}
        ORDER BY created_at DESC, id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    ),
  ]);
  return ok({
    users: pageRes.rows,
    pagination: pageMeta(countRes.rows[0].n, page, limit),
  });
});
