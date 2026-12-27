import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole } from "@/lib/server/http";

const schema = z.object({ id: z.string().uuid().optional() });

/** Mark one notification (by id) or all of the caller's notifications read. */
export const POST = route(async (req) => {
  const user = await requireRole(req, ["customer", "restaurant", "delivery", "admin"]);
  const body = schema.parse(await readJson(req).catch(() => ({})));
  if (body.id) {
    await query("UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2", [body.id, user.id]);
  } else {
    await query("UPDATE notifications SET is_read = true WHERE user_id = $1 AND NOT is_read", [user.id]);
  }
  return ok({ ok: true });
});
