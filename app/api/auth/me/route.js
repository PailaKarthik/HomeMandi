import { route, ok, requireAuth } from "@/lib/serverApi";
import { publicUser } from "@/lib/auth";

export const GET = route(async (req) => {
  const user = await requireAuth(req);
  return ok({ user: publicUser(user) });
});
