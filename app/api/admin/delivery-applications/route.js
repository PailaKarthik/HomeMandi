import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(
    `SELECT a.*, u.name AS applicant_name, u.email AS applicant_email, u.role AS applicant_role
       FROM delivery_applications a
       JOIN users u ON u.id = a.user_id
      ORDER BY CASE a.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
               a.created_at DESC`
  );
  return ok({
    applications: rows.map((a) => ({
      id: a.id,
      userId: a.user_id,
      applicantName: a.applicant_name,
      applicantEmail: a.applicant_email,
      applicantRole: a.applicant_role,
      name: a.name,
      phone: a.phone,
      city: a.city,
      vehicle: a.vehicle,
      note: a.note || "",
      status: a.status,
      createdAt: a.created_at,
      decidedAt: a.decided_at || null,
    })),
  });
});
