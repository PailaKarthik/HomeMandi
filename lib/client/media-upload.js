import { getToken } from "./api-client";

/**
 * Upload one image file to /api/media (object storage when configured
 * server-side, Postgres otherwise) and resolve with the stored image
 * URL to save on a banner / restaurant / dish.
 */
export async function uploadImageFile(file) {
  if (!file) throw new Error("Choose an image file first.");
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const formData = new FormData();
  formData.append("file", file);
  const token = getToken();
  const res = await fetch("/api/media", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed. Please try again.");
  return data.media.url;
}
