import { z } from "zod";
import { withTransaction } from "@/lib/server/db";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const schema = z.object({ action: z.enum(["approve", "reject"]) });

/**
 * Decide a delivery partner request. Approval upgrades the applicant
 * from customer to delivery role in the same transaction; rejection
 * only marks the application declined (they may apply again).
 */
export const POST = route(async (req, { params }) => {
  const admin = await requireRole(req, ["admin"]);
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new ApiError(404, "Delivery application not found.");
  }
  const body = schema.parse(await readJson(req));

  const result = await withTransaction(async (client) => {
    const { rows } = await client.query("SELECT * FROM delivery_applications WHERE id = $1 FOR UPDATE", [id]);
    const app = rows[0];
    if (!app) throw new ApiError(404, "Delivery application not found.");
    if (app.status !== "pending") throw new ApiError(409, "This application was already decided.");

    if (body.action === "reject") {
      await client.query(
        "UPDATE delivery_applications SET status = 'rejected', decided_at = now() WHERE id = $1",
        [id]
      );
      return { status: "rejected" };
    }

    await client.query(
      "UPDATE delivery_applications SET status = 'approved', decided_at = now() WHERE id = $1",
      [id]
    );
    await client.query(
      "UPDATE users SET role = 'delivery', updated_at = now() WHERE id = $1 AND role = 'customer'",
      [app.user_id]
    );
    return { status: "approved" };
  });

  return ok({ applicationId: id, ...result, decidedBy: admin.id });
});
