import { z } from "zod";
import { query } from "@/lib/server/db";
import { verifyPassword, signToken, publicUser } from "@/lib/server/auth";
import { route, ok, readJson, ApiError } from "@/lib/server/http";

const schema = z.object({
  email: z.string().trim().min(1, "Email or phone number is required").max(254),
  password: z.string().min(1, "Password is required").max(128),
});

export const POST = route(async (req) => {
  const body = schema.parse(await readJson(req));

  const identifier = body.email.trim();
  const isEmail = identifier.includes("@");
  const phoneDigits = identifier.replace(/\D/g, "");

  let rows;

  if (isEmail) {
    const result = await query(
      `SELECT * FROM users
       WHERE LOWER(email) = LOWER($1)
       LIMIT 2`,
      [identifier]
    );
    rows = result.rows;
  } else {
    if (phoneDigits.length < 10) {
      throw new ApiError(401, "Invalid email/phone number or password.");
    }

    const result = await query(
      `SELECT * FROM users
       WHERE regexp_replace(COALESCE(phone, ''), '[^0-9]', '', 'g') = $1
       LIMIT 2`,
      [phoneDigits]
    );
    rows = result.rows;
  }

  // Reject ambiguous phone numbers instead of logging into an arbitrary account.
  const user = rows.length === 1 ? rows[0] : null;

  if (!user || !(await verifyPassword(body.password, user.password_hash))) {
    throw new ApiError(401, "Invalid email/phone number or password.");
  }

  if (!user.is_active) {
    throw new ApiError(403, "This account has been deactivated. Contact support.");
  }

  return ok({
    token: signToken(user),
    user: publicUser(user),
  });
});
