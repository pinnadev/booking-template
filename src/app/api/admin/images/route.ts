import { DomainError } from "@/domain/errors";
import { MAX_IMAGE_UPLOAD_BYTES } from "@/domain/images";
import { getAdminSession } from "@/server/auth/session";
import { storeImage } from "@/server/services/images";

/** Upload one photo (multipart field `file`). Admins only. */
export async function POST(request: Request) {
  if (!(await getAdminSession())) return Response.json({ code: "UNAUTHENTICATED" }, { status: 401 });

  // Refuse an oversized body before reading it into memory (the multipart envelope adds a little).
  const length = Number(request.headers.get("content-length"));
  if (!Number.isFinite(length) || length <= 0) return Response.json({ code: "IMAGE_TYPE" }, { status: 411 });
  if (length > MAX_IMAGE_UPLOAD_BYTES + 64 * 1024) return Response.json({ code: "IMAGE_TOO_LARGE" }, { status: 413 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ code: "IMAGE_TYPE" }, { status: 400 });

  try {
    return Response.json(await storeImage(file), { status: 201 });
  } catch (error) {
    if (error instanceof DomainError) return Response.json({ code: error.code }, { status: 400 });
    throw error;
  }
}
