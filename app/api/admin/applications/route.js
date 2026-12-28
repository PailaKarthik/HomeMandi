import { query } from "@/lib/server/db";
import { route, ok, requireRole } from "@/lib/server/http";
import { parseOffsetParams, pageMeta } from "@/lib/server/pagination";

export const dynamic = "force-dynamic";

const STATUSES = ["pending", "approved", "rejected"];

/**
 * Restaurant applications for the admin — offset paginated.
 * Params: ?page=&limit=&status=pending|approved|rejected (omit/all = all).
 * Pending first (newest on top) within a page. Returns the page slice,
 * { pagination } for the filtered total, and { counts } for every status
 * so filter labels stay true without downloading all rows.
 */
export const GET = route(async (req) => {
  await requireRole(req, ["admin"]);
  const { page, limit, offset } = parseOffsetParams(req, { defaultLimit: 20, maxLimit: 100 });
  const { searchParams } = new URL(req.url);
  const status = STATUSES.includes(searchParams.get("status")) ? searchParams.get("status") : null;

  const whereSql = status ? "WHERE a.status = $1" : "";
  const params = status ? [status] : [];

  const [countRes, pageRes, statusRes] = await Promise.all([
    query(`SELECT count(*)::int AS n FROM partner_applications a ${whereSql}`, params),
    query(
      `SELECT a.*, u.name AS applicant_name, u.email AS applicant_email,
              u.phone AS applicant_phone, u.role AS applicant_role, u.created_at AS account_created_at
         FROM partner_applications a
         JOIN users u ON u.id = a.user_id
         ${whereSql}
        ORDER BY CASE a.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
                 a.created_at DESC, a.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    ),
    query("SELECT status, count(*)::int AS n FROM partner_applications GROUP BY status"),
  ]);
  const counts = { pending: 0, approved: 0, rejected: 0, total: 0 };
  for (const r of statusRes.rows) { counts[r.status] = r.n; counts.total += r.n; }

  return ok({
    pagination: pageMeta(countRes.rows[0].n, page, limit),
    counts,
    applications: pageRes.rows.map((a) => ({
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
