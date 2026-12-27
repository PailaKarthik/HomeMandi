import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(
    `SELECT a.*, u.name AS applicant_name, u.role AS applicant_role
       FROM partner_applications a
       JOIN users u ON u.id = a.user_id
      ORDER BY CASE a.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
               a.created_at DESC`
  );
  return ok({
    applications: rows.map((a) => ({
      id: a.id,
      restaurantName: a.restaurant_name,
      ownerName: a.owner_name,
      email: a.email,
      phone: a.phone,
      city: a.city,
      area: a.area || "",
      cuisine: a.cuisine || "",
      message: a.message || "",
      status: a.status,
      restaurantId: a.restaurant_id || null,
      applicantName: a.applicant_name,
      applicantRole: a.applicant_role,
      userId: a.user_id,
      createdAt: a.created_at,
      decidedAt: a.decided_at || null,
    })),
  });
});
