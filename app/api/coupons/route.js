import { fetchCoupons } from "@/lib/server/catalog";
import { route, ok } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Public list of active coupons (for the checkout dropdown + offers strip data is server-side). */
export const GET = route(async () => {
  const coupons = await fetchCoupons();
  return ok({ coupons });
});
