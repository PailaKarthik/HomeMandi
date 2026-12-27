import { z } from "zod";
import { query } from "@/lib/server/db";
import { mapBanner } from "@/lib/server/catalog";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

const patchSchema = z
  .object({
    isActive: z.boolean().optional(),
    title: z.string().trim().min(1).max(120).optional(),
    subtitle: z.string().trim().max(200).optional(),
    imageUrl: z.string().trim().min(1).max(3_000_000).optional(),
    linkUrl: z.string().trim().max(500).optional(),
    sortOrder: z.number().int().min(0).max(9999).optional(),
  })
  .refine((b) => Object.keys(b).length > 0, { message: "Nothing to update." });

const FIELD_COLUMNS = {
  isActive: "is_active",
  title: "title",
  subtitle: "subtitle",
  imageUrl: "image_url",
  linkUrl: "link_url",
  sortOrder: "sort_order",
};

export const PATCH = route(async (req, { params }) => {
  await requireRole(req, ["admin"]);
  const { id } = await params;
  const body = patchSchema.parse(await readJson(req));

  const sets = [];
  const values = [];
  for (const [field, column] of Object.entries(FIELD_COLUMNS)) {
    if (body[field] !== undefined) {
      values.push(body[field]);
      sets.push(`${column} = $${values.length}`);
    }
  }
  values.push(id);
  const { rows } = await query(
    `UPDATE banners SET ${sets.join(", ")}, updated_at = now() WHERE id = $${values.length} RETURNING *`,
    values
  );
  if (!rows[0]) throw new ApiError(404, "Banner not found.");
  return ok({ banner: mapBanner(rows[0]) });
});

export const DELETE = route(async (req, { params }) => {
  await requireRole(req, ["admin"]);
  const { id } = await params;
  const { rows } = await query("DELETE FROM banners WHERE id = $1 RETURNING *", [id]);
  if (!rows[0]) throw new ApiError(404, "Banner not found.");
  return ok({ removed: mapBanner(rows[0]) });
});
