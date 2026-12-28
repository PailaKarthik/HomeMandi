import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const schema = z.object({
  status: z.enum(["open", "resolved"]).optional(),
  adminNote: z.string().trim().max(500).optional(),
}).refine((b) => b.status !== undefined || b.adminNote !== undefined, {
  message: "Nothing to update.",
});

/** Update a complaint's status / admin note (admin only). */
export const PATCH = route(async (req, { params }) => {
  await requireRole(req, ["admin"]);
  const { id } = await params;
  const body = schema.parse(await readJson(req));

  const sets = [];
  const values = [];
  if (body.status !== undefined) { values.push(body.status); sets.push(`status = $${values.length}`); }
  if (body.adminNote !== undefined) { values.push(body.adminNote); sets.push(`admin_note = $${values.length}`); }
  sets.push("updated_at = now()");
  values.push(id);

  const { rows } = await query(
    `UPDATE complaints SET ${sets.join(", ")} WHERE id = $${values.length} RETURNING *`,
    values
  );
  if (!rows[0]) throw new ApiError(404, "Complaint not found.");
  const c = rows[0];
  return ok({
    complaint: { id: c.id, status: c.status, adminNote: c.admin_note || "", updatedAt: c.updated_at },
  });
});

/** Delete a complaint (admin only). */
export const DELETE = route(async (req, { params }) => {
  await requireRole(req, ["admin"]);
  const { id } = await params;
  const { rows } = await query("DELETE FROM complaints WHERE id = $1 RETURNING id", [id]);
  if (!rows[0]) throw new ApiError(404, "Complaint not found.");
  return ok({ deleted: true });
});
