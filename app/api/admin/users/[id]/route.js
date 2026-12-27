import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

const schema = z.object({ isActive: z.boolean() });

export const PATCH = route(async (req, { params }) => {
  const admin = await requireRole(req, ["admin"]);
  const { id } = await params;
  const body = schema.parse(await readJson(req));
  if (id === admin.id && body.isActive === false) {
    throw new ApiError(400, "You cannot deactivate your own admin account.");
  }
  const { rows } = await query(
    "UPDATE users SET is_active = $2, updated_at = now() WHERE id = $1 RETURNING id, name, email, phone, role, is_active, created_at",
    [id, body.isActive]
  );
  if (!rows[0]) throw new ApiError(404, "User not found.");
  return ok({ user: rows[0] });
});
