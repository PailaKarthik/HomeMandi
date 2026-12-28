import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const pincode = z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit pincode").or(z.literal(""));

const schema = z.object({
  restaurantName: z.string().trim().min(2, "Please enter your restaurant name").max(80),
  ownerName: z.string().trim().min(2, "Please enter the owner name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  phone: z.string().trim().min(10, "Phone needs at least 10 digits").max(20),
  city: z.string().trim().min(2, "Please enter your city").max(60),
  area: z.string().trim().max(80).default(""),
  cuisine: z.string().trim().max(80).default(""),
  message: z.string().trim().max(500).default(""),
  // Full application details the admin verifies before approving.
  address: z.string().trim().min(5, "Please enter the full address of your restaurant").max(300),
  pincode: pincode.default(""),
  alternatePhone: z.string().trim().max(20).default(""),
  openingTime: z.string().trim().max(20).default(""),
  closingTime: z.string().trim().max(20).default(""),
  deliveryTime: z.string().trim().max(30).default(""),
  minOrder: z.coerce.number().int().min(0).max(100000).default(199),
  experience: z.string().trim().max(120).default(""),
  fssaiNumber: z.string().trim().max(40).default(""),
  gstNumber: z.string().trim().max(30).default(""),
  website: z.string().trim().max(200).default(""),
  instagram: z.string().trim().max(120).default(""),
  image: z.string().trim().max(500).default(""),
});

function shape(a) {
  if (!a) return null;
  return {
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
    restaurantSlug: a.restaurant_slug || null,
    createdAt: a.created_at,
    decidedAt: a.decided_at || null,
  };
}

export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer", "restaurant"]);
  const { rows } = await query(
    `SELECT a.*, r.slug AS restaurant_slug
       FROM partner_applications a
       LEFT JOIN restaurants r ON r.id = a.restaurant_id
      WHERE a.user_id = $1 ORDER BY a.created_at DESC LIMIT 1`,
    [user.id]
  );
  return ok({ application: rows[0] ? shape(rows[0]) : null });
});

export const POST = route(async (req) => {
  const user = await requireRole(req, ["customer", "restaurant"]);
  const body = schema.parse(await readJson(req));

  const { rows: existing } = await query(
    "SELECT status FROM partner_applications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1",
    [user.id]
  );
  const latest = existing[0];
  if (latest && latest.status === "pending") {
    throw new ApiError(409, "Your application is already being reviewed. Please wait for our reply.");
  }
  if (latest && latest.status === "approved") {
    throw new ApiError(409, "Your restaurant is already approved. Open your dashboard to manage it.");
  }

  const { rows } = await query(
    `INSERT INTO partner_applications
       (user_id, restaurant_name, owner_name, email, phone, city, area, cuisine, message,
        address, pincode, alternate_phone, opening_time, closing_time, delivery_time,
        min_order, experience, fssai_number, gst_number, website, instagram, image)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
     RETURNING *`,
    [
      user.id, body.restaurantName, body.ownerName, body.email, body.phone, body.city,
      body.area, body.cuisine, body.message, body.address, body.pincode, body.alternatePhone,
      body.openingTime, body.closingTime, body.deliveryTime, body.minOrder, body.experience,
      body.fssaiNumber, body.gstNumber, body.website, body.instagram, body.image,
    ]
  );
  return ok({ application: shape(rows[0]) }, 201);
});
