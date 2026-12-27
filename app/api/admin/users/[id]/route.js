import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

const ROLES = ["customer", "restaurant", "delivery", "admin"];

const patchSchema = z
  .object({
    isActive: z.boolean().optional(),
    role: z.enum(ROLES).optional(),
  })
  .refine((b) => b.isActive !== undefined || b.role !== undefined, {
    message: "Nothing to update: send isActive and/or role.",
  });

const USER_COLUMNS = "id, name, email, phone, role, is_active, created_at";

/** Block the platform from ending up with zero admins. */
async function assertNotLastAdmin(targetId, { demotes = false, deactivates = false } = {}) {
  if (!demotes && !deactivates) return;
  const { rows } = await query("SELECT role, is_active FROM users WHERE id = $1", [targetId]);
  const target = rows[0];
  if (!target || target.role !== "admin" || !target.is_active) return;
  const { rows: countRows } = await query(
    "SELECT count(*)::int AS n FROM users WHERE role = 'admin' AND is_active = true"
  );
  if (countRows[0].n <= 1) {
    throw new ApiError(400, "This is the last active admin — promote another user to admin first.");
  }
}

export const PATCH = route(async (req, { params }) => {
  const admin = await requireRole(req, ["admin"]);
  const { id } = await params;
  const body = patchSchema.parse(await readJson(req));

  if (id === admin.id && body.isActive === false) {
    throw new ApiError(400, "You cannot deactivate your own admin account.");
  }
  if (id === admin.id && body.role && body.role !== "admin") {
    throw new ApiError(400, "You cannot demote your own admin account. Ask another admin to do it.");
  }
  await assertNotLastAdmin(id, {
    demotes: Boolean(body.role && body.role !== "admin"),
    deactivates: body.isActive === false,
  });

  const sets = [];
  const values = [id];
  if (body.isActive !== undefined) { values.push(body.isActive); sets.push(`is_active = $${values.length}`); }
  if (body.role !== undefined) { values.push(body.role); sets.push(`role = $${values.length}`); }
  sets.push("updated_at = now()");

  const { rows } = await query(
    `UPDATE users SET ${sets.join(", ")} WHERE id = $1 RETURNING ${USER_COLUMNS}`,
    values
  );
  if (!rows[0]) throw new ApiError(404, "User not found.");
  return ok({ user: rows[0] });
});

export const DELETE = route(async (req, { params }) => {
  const admin = await requireRole(req, ["admin"]);
  const { id } = await params;

  if (id === admin.id) {
    throw new ApiError(400, "You cannot remove your own admin account.");
  }
  await assertNotLastAdmin(id, { demotes: true });

  // Hard-delete only clean accounts: a user with orders, a kitchen or
  // deliveries is part of platform history — block them instead.
  const { rows: checks } = await query(
    `SELECT
       (SELECT count(*) FROM orders WHERE customer_id = $1) +
       (SELECT count(*) FROM restaurants WHERE owner_id = $1) +
       (SELECT count(*) FROM delivery_assignments WHERE rider_id = $1) AS related`,
    [id]
  );
  if (checks[0].related > 0) {
    throw new ApiError(
      409,
      "This user has orders, a restaurant or deliveries, so they cannot be permanently removed. Block the account instead."
    );
  }

  const { rows } = await query(`DELETE FROM users WHERE id = $1 RETURNING ${USER_COLUMNS}`, [id]);
  if (!rows[0]) throw new ApiError(404, "User not found.");
  return ok({ removed: rows[0] });
});
