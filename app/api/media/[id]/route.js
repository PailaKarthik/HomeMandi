import { NextResponse } from "next/server";
import { getMedia, getS3Object } from "@/lib/server/media";

export const dynamic = "force-dynamic";

/**
 * Public: serve one stored image (bytes stream from object storage, or
 * from Postgres for legacy rows) with long-lived immutable caching, so
 * browsers/CDNs fetch each image once.
 */
export async function GET(req, { params }) {
  const { id } = await params;
  try {
    const media = await getMedia(id);
    if (!media) return NextResponse.json({ error: "Image not found." }, { status: 404 });
    const bytes = media.s3Key ? await getS3Object(media.s3Key) : media.data;
    if (!bytes) return NextResponse.json({ error: "Image not found." }, { status: 404 });
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": media.mime,
        "Cache-Control": "public, max-age=31536000, immutable",
        ETag: `"${id}"`,
      },
    });
  } catch (err) {
    console.error("[media] serve failed:", err?.message);
    return NextResponse.json({ error: "Could not load the image." }, { status: 502 });
  }
}
