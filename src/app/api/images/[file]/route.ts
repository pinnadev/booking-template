import { NotFoundError } from "@/domain/errors";
import { readImage } from "@/server/services/images";

/**
 * Serves an uploaded photo. A file never changes once written (a new upload gets
 * a new name), so browsers and proxies may keep it forever.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/images/[file]">) {
  const { file } = await params;
  try {
    const data = await readImage(file);
    return new Response(new Uint8Array(data), {
      headers: {
        "content-type": "image/webp",
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof NotFoundError) return new Response("Not found", { status: 404 });
    throw error;
  }
}
