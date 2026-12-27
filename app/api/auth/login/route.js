import { z } from "zod";
import { query } from "@/lib/server/db";
import { verifyPassword, signToken, publicUser } from "@/lib/server/auth";
import { route, ok, readJson, ApiError } from "@/lib/server/http";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required").max(128),
});

export const POST = route(async (req) => {
  const body = schema.parse(await readJson(req));
  const { rows } = await query("SELECT * FROM users WHERE email = $1", [body.email]);
  const user = rows[0];
  // Same message for unknown email / wrong password — no account enumeration.
  if (!user || !(await verifyPassword(body.password, user.password_hash))) {
    throw new ApiError(401, "Invalid email or password.");
  }
  if (!user.is_active) throw new ApiError(403, "This account has been deactivated. Contact support.");
  return ok({ token: signToken(user), user: publicUser(user) });
});
