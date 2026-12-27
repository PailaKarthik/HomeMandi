import { z } from "zod";
import { query } from "@/lib/server/db";
import { hashPassword, signToken, publicUser } from "@/lib/server/auth";
import { route, ok, readJson, ApiError } from "@/lib/server/http";
import { REGISTERABLE_ROLES } from "@/lib/domain/roles";

const schema = z.object({
  name: z.string().trim().min(2, "Name needs at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password needs at least 8 characters")
    .max(128)
    .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), "Password needs at least one letter and one number"),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((v) => {
      const digits = v.replace(/\D/g, "");
      return digits.length === 0 || digits.length >= 10;
    }, "Phone number needs at least 10 digits")
    .optional()
    .default(""),
  role: z.enum(REGISTERABLE_ROLES).default("customer"),
});

export const POST = route(async (req) => {
  const body = schema.parse(await readJson(req));
  const existing = await query("SELECT id FROM users WHERE email = $1", [body.email]);
  if (existing.rows[0]) throw new ApiError(409, "An account with this email already exists. Please log in.");

  const hash = await hashPassword(body.password);
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, phone, role)
     VALUES ($1,$2,$3,$4,$5)
     RETURNING id, name, email, phone, role, is_active`,
    [body.name, body.email, hash, body.phone || "", body.role]
  );
  const user = rows[0];
  return ok({ token: signToken(user), user: publicUser(user) }, 201);
});
