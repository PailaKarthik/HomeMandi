import { z } from "zod";
import { withTransaction } from "@/lib/server/db";
import { slugifyRestaurantName } from "@/lib/server/catalog";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const schema = z.object({ action: z.enum(["approve", "reject"]) });

async function uniqueSlug(client, name) {
  const base = slugifyRestaurantName(name);
  let slug = base;
  for (let n = 2; n <= 50; n += 1) {
    const { rows } = await client.query("SELECT 1 FROM restaurants WHERE slug = $1", [slug]);
    if (!rows[0]) break;
    slug = `${base}-${n}`;
  }
  return slug;
}

export const POST = route(async (req, { params }) => {
  const admin = await requireRole(req, ["admin"]);
  const { id } = await params;
  const body = schema.parse(await readJson(req));

  const result = await withTransaction(async (client) => {
    const { rows } = await client.query("SELECT * FROM partner_applications WHERE id = $1 FOR UPDATE", [id]);
    const app = rows[0];
    if (!app) throw new ApiError(404, "Application not found.");
    if (app.status !== "pending") throw new ApiError(409, "This application was already decided.");

    if (body.action === "reject") {
      await client.query(
        "UPDATE partner_applications SET status = 'rejected', decided_at = now() WHERE id = $1",
        [id]
      );
      return { status: "rejected", restaurantId: null };
    }

    // Approve → create the restaurant, owned by the applicant, live right away.
    const slug = await uniqueSlug(client, app.restaurant_name);
    const { rows: created } = await client.query(
      `INSERT INTO restaurants
         (owner_id, slug, name, city, area, cuisine, tagline, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'approved')
       RETURNING id, slug`,
      [app.user_id, slug, app.restaurant_name, app.city, app.area, app.cuisine, app.message]
    );
    await client.query(
      "UPDATE partner_applications SET status = 'approved', restaurant_id = $2, decided_at = now() WHERE id = $1",
      [id, created[0].id]
    );
    // The applicant becomes a restaurant partner (role upgrade on next login).
    await client.query(
      "UPDATE users SET role = 'restaurant', updated_at = now() WHERE id = $1 AND role = 'customer'",
      [app.user_id]
    );
    return { status: "approved", restaurantId: created[0].id, slug: created[0].slug };
  });

  return ok({ applicationId: id, ...result, decidedBy: admin.id });
});
