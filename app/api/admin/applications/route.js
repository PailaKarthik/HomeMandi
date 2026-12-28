import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * All restaurant applications for the admin — pending first (newest on
 * top), then approved, then rejected. Includes every form field the
 * applicant submitted plus their account details.
 */
export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { rows } = await query(
    `SELECT a.*, u.name AS applicant_name, u.email AS applicant_email,
            u.phone AS applicant_phone, u.role AS applicant_role, u.created_at AS account_created_at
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
      address: a.address || "",
      pincode: a.pincode || "",
      alternatePhone: a.alternate_phone || "",
      openingTime: a.opening_time || "",
      closingTime: a.closing_time || "",
      deliveryTime: a.delivery_time || "",
      minOrder: a.min_order ?? 199,
      experience: a.experience || "",
      fssaiNumber: a.fssai_number || "",
      gstNumber: a.gst_number || "",
      website: a.website || "",
      instagram: a.instagram || "",
      image: a.image || "",
      status: a.status,
      restaurantId: a.restaurant_id || null,
      applicantName: a.applicant_name,
      applicantEmail: a.applicant_email,
      applicantPhone: a.applicant_phone || "",
      applicantRole: a.applicant_role,
      accountCreatedAt: a.account_created_at,
      userId: a.user_id,
      createdAt: a.created_at,
      decidedAt: a.decided_at || null,
    })),
  });
});
