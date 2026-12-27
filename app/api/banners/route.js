import { fetchBanners } from "@/lib/server/catalog";
import { route, ok } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Public: active home banners in display order. */
export const GET = route(async () => ok({ banners: await fetchBanners() }));
