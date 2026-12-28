import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(
    `SELECT c.*, u.name AS user_name, u.email AS user_email, u.role AS user_role
       FROM complaints c
       JOIN users u ON u.id = c.user_id
      ORDER BY CASE c.status WHEN 'open' THEN 0 ELSE 1 END, c.created_at DESC
      LIMIT 300`
  );
  return ok({
    complaints: rows.map((c) => ({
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
