import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(
    "SELECT id, name, email, phone, role, is_active, created_at FROM users ORDER BY created_at DESC LIMIT 200"
  );
  return ok({ users: rows });
});
