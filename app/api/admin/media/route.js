import { route, ok, requireRole, ApiError } from "@/lib/server/http";
import { storeImage } from "@/lib/server/media";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/media — admin-only image upload (multipart form field
 * "file"). Stores the image in Postgres and returns its app URL
 * (/api/media/<id>) to save on a banner.
 */
export const POST = route(async (req) => {
  const admin = await requireRole(req, ["admin"]);
  let form;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "Send the image as a file upload.");
  }
  const file = form.get("file");
  const stored = await storeImage(file, admin.id);
  return ok({ media: stored }, 201);
});
