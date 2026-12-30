import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  restaurantPct: z.number().int().min(0).max(100),
  riderEarning: z.number().int().min(0).max(10000),
});
const paidSchema = z.object({ ids: z.array(z.string().uuid()).min(1).max(200) });

const SELECT = `SELECT restaurant_pct AS "restaurantPct", 100 - restaurant_pct AS "platformPct",
  rider_earning AS "riderEarning" FROM commission_settings WHERE id = 1`;

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(SELECT);
  return ok({ settings: rows[0] });
});

export const PUT = route(async (req) => {
  await requireRole(req, ["admin"]);
  const body = settingsSchema.parse(await readJson(req));
  await query(
    "UPDATE commission_settings SET restaurant_pct = $1, rider_earning = $2, updated_at = now() WHERE id = 1",
    [body.restaurantPct, body.riderEarning]
  );
  const { rows } = await query(SELECT);
  return ok({ settings: rows[0] });
});

/** Records that entries were settled outside the app. No money is transferred. */
export const POST = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { ids } = paidSchema.parse(await readJson(req));
  const { rowCount } = await query(
    "UPDATE earnings_ledger SET status = 'paid', paid_at = now() WHERE id = ANY($1::uuid[]) AND status = 'payable' AND account_type <> 'platform'",
    [ids]
  );
  return ok({ updated: rowCount });
});
