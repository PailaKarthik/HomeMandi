
import { z } from "zod";
import { query } from "@/lib/server/db";
import { route, ok, readJson, requireRole, ApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const pincode = z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit pincode").or(z.literal(""));

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").default(""),
  phone: z.string().trim().min(10, "Enter a valid phone number.").max(20),
  city: z.string().trim().min(2, "Enter your city.").max(60),
  vehicle: z.enum(["bike", "scooter"]).default("bike"),
  note: z.string().trim().max(500).default(""),
  // Full details the admin verifies before approving.
  address: z.string().trim().min(5, "Please enter your full address").max(300),
  pincode: pincode.default(""),
  areas: z.string().trim().max(200).default(""),
  licenceNumber: z.string().trim().max(40).default(""),
  vehicleNumber: z.string().trim().max(20).default(""),
  availability: z.string().trim().max(200).default(""),
  emergencyName: z.string().trim().max(80).default(""),
  emergencyPhone: z.string().trim().max(20).default(""),
  experience: z.string().trim().max(120).default(""),
});

function shape(r) {
  return {
    id: r.id,
    name: r.name,
    email: r.email || "",
    phone: r.phone,
    city: r.city,
    vehicle: r.vehicle,
    note: r.note || "",
    address: r.address || "",
    pincode: r.pincode || "",
    areas: r.areas || "",
    licenceNumber: r.licence_number || "",
    vehicleNumber: r.vehicle_number || "",
    availability: r.availability || "",
    emergencyName: r.emergency_name || "",
    emergencyPhone: r.emergency_phone || "",
    experience: r.experience || "",
    status: r.status,
    createdAt: r.created_at,
    decidedAt: r.decided_at || null,
  };
}

/** The signed-in customer's own delivery application (or null). */
export const GET = route(async (req) => {
  const user = await requireRole(req, ["customer", "delivery"]);
  const { rows } = await query(
    "SELECT * FROM delivery_applications WHERE user_id = $1",
    [user.id]
  );
  return ok({ application: rows[0] ? shape(rows[0]) : null, role: user.role });
});

/**
 * Apply to become a delivery partner. One row per user: re-applying
 * after a rejection (or updating while pending) resets it to pending.
 * Admin approval (in the admin panel) upgrades the account role
 * customer -> delivery.
 */
export const POST = route(async (req) => {
  const user = await requireRole(req, ["customer"]);
  const body = schema.parse(await readJson(req));
  const email = body.email || user.email;

  const { rows } = await query(
    `INSERT INTO delivery_applications
       (user_id, name, email, phone, city, vehicle, note,
        address, pincode, areas, licence_number, vehicle_number, availability,
        emergency_name, emergency_phone, experience)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
     ON CONFLICT (user_id) DO UPDATE SET
       name = EXCLUDED.name, email = EXCLUDED.email, phone = EXCLUDED.phone,
       city = EXCLUDED.city, vehicle = EXCLUDED.vehicle, note = EXCLUDED.note,
       address = EXCLUDED.address, pincode = EXCLUDED.pincode, areas = EXCLUDED.areas,
       licence_number = EXCLUDED.licence_number, vehicle_number = EXCLUDED.vehicle_number,
       availability = EXCLUDED.availability, emergency_name = EXCLUDED.emergency_name,
       emergency_phone = EXCLUDED.emergency_phone, experience = EXCLUDED.experience,
       status = 'pending', decided_at = NULL
     RETURNING *`,
    [
      user.id, body.name, email, body.phone, body.city, body.vehicle, body.note,
      body.address, body.pincode, body.areas, body.licenceNumber, body.vehicleNumber,
      body.availability, body.emergencyName, body.emergencyPhone, body.experience,
    ]
  );

  if (!rows[0]) {
    throw new ApiError(500, "Could not save your application. Please try again.");
  }

  return ok({ application: shape(rows[0]) }, 201);
});
