import { NextResponse } from "next/server";
import { getMedia } from "@/lib/server/media";

export const dynamic = "force-dynamic";

/** Public: serve one Postgres-stored image with long-lived caching. */
export async function GET(req, { params }) {
  const { id } = await params;
  const media = await getMedia(id);
  if (!media) return NextResponse.json({ error: "Image not found." }, { status: 404 });
  return new NextResponse(media.data, {
    headers: {
      "Content-Type": media.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: `"${id}"`,
    },
  });
}
