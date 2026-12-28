import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * All delivery partner applications for the admin — pending first
 * (newest on top), then approved, then rejected. Includes every form
 * field the applicant submitted plus their account details.
 */
export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(
    `SELECT a.*, u.name AS applicant_name, u.email AS applicant_email,
            u.phone AS applicant_phone, u.role AS applicant_role, u.created_at AS account_created_at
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
      applicantPhone: a.applicant_phone || "",
      applicantRole: a.applicant_role,
      accountCreatedAt: a.account_created_at,
      name: a.name,
      email: a.email || a.applicant_email,
      phone: a.phone,
      city: a.city,
      vehicle: a.vehicle,
      note: a.note || "",
      address: a.address || "",
      pincode: a.pincode || "",
      areas: a.areas || "",
      licenceNumber: a.licence_number || "",
      vehicleNumber: a.vehicle_number || "",
      availability: a.availability || "",
      emergencyName: a.emergency_name || "",
      emergencyPhone: a.emergency_phone || "",
      experience: a.experience || "",
      status: a.status,
      createdAt: a.created_at,
      decidedAt: a.decided_at || null,
    })),
  });
});
