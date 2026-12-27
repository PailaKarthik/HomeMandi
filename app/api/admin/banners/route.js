import { z } from "zod";
import { query } from "@/lib/server/db";
import { mapBanner } from "@/lib/server/catalog";
import { route, ok, readJson, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const imageUrl = z
  .string()
  .trim()
  .min(1)
  .max(3_000_000)
  .refine((v) => v.startsWith("http://") || v.startsWith("https://") || v.startsWith("/") || v.startsWith("data:image/"), {
    message: "Image must be an http(s) URL, an app path, or an uploaded image.",
  });

const createSchema = z.object({
  title: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(200).default(""),
  imageUrl,
  linkUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || v.startsWith("/") || v.startsWith("http://") || v.startsWith("https://"), {
      message: "Link must be an internal path or an http(s) URL.",
    })
    .default(""),
  // Optional now: the admin form only uploads an image + title, so the
  // server appends new banners after the current last position.
  sortOrder: z.number().int().min(0).max(9999).optional(),
});

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query("SELECT * FROM banners ORDER BY sort_order ASC, created_at ASC");
  return ok({ banners: rows.map(mapBanner) });
});

export const POST = route(async (req) => {
  await requireRole(req, ["admin"]);
  const body = createSchema.parse(await readJson(req));
  const { rows } = await query(
    `INSERT INTO banners (title, subtitle, image_url, link_url, sort_order)
     VALUES ($1,$2,$3,$4, COALESCE($5, (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM banners)))
     RETURNING *`,
    [body.title, body.subtitle, body.imageUrl, body.linkUrl, body.sortOrder ?? null]
  );
  return ok({ banner: mapBanner(rows[0]) }, 201);
});
