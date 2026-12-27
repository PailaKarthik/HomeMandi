import { route, ok, requireAuth } from "@/lib/server/http";
import { publicUser } from "@/lib/server/auth";

export const GET = route(async (req) => {
  const user = await requireAuth(req);
  return ok({ user: publicUser(user) });
});
