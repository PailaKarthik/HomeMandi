import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";
import { parseOffsetParams, pageMeta } from "@/lib/server/pagination";

export const dynamic = "force-dynamic";

const STATUSES = ["pending", "approved", "rejected"];

/**
 * Delivery partner applications for the admin — offset paginated.
 * Params: ?page=&limit=&status=pending|approved|rejected (omit/all = all).
 * Returns the page slice, { pagination } for the filtered total, and
 * { counts } per status for the filter labels.
 */
export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { page, limit, offset } = parseOffsetParams(req, { defaultLimit: 20, maxLimit: 100 });
  const { searchParams } = new URL(req.url);
  const status = STATUSES.includes(searchParams.get("status")) ? searchParams.get("status") : null;

  const whereSql = status ? "WHERE a.status = $1" : "";
  const params = status ? [status] : [];

  const [countRes, pageRes, statusRes] = await Promise.all([
    query(`SELECT count(*)::int AS n FROM delivery_applications a ${whereSql}`, params),
    query(
      `SELECT a.*, u.name AS applicant_name, u.email AS applicant_email,
              u.phone AS applicant_phone, u.role AS applicant_role, u.created_at AS account_created_at
         FROM delivery_applications a
         JOIN users u ON u.id = a.user_id
         ${whereSql}
        ORDER BY CASE a.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
                 a.created_at DESC, a.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    ),
    query("SELECT status, count(*)::int AS n FROM delivery_applications GROUP BY status"),
  ]);
  const counts = { pending: 0, approved: 0, rejected: 0, total: 0 };
  for (const r of statusRes.rows) { counts[r.status] = r.n; counts.total += r.n; }

  return ok({
    pagination: pageMeta(countRes.rows[0].n, page, limit),
    counts,
    applications: pageRes.rows.map((a) => ({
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
