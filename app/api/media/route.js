import { route, ok, requireAuth, ApiError } from "@/lib/server/http";
import { storeImage } from "@/lib/server/media";

export const dynamic = "force-dynamic";

/**
 * POST /api/media — image upload for any logged-in user (admin banners,
 * restaurant photos, dish photos). Multipart field "file". Bytes go to
 * object storage when S3_* envs are configured (see lib/server/media.js),
 * otherwise to Postgres. Returns { media: { id, url, mime, size } }.
 */
export const POST = route(async (req) => {
  const user = await requireAuth(req);
  let form;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "Send the image as a file upload.");
  }
  const stored = await storeImage(form.get("file"), user.id);
  return ok({ media: stored }, 201);
});
