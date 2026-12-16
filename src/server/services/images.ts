import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OutputInfo } from "sharp";
import { DomainError, NotFoundError } from "@/domain/errors";
import {
  IMAGE_UPLOAD_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  UPLOADED_IMAGE_PREFIX,
  type ImageUploadErrorCode,
} from "@/domain/images";
import { env } from "@/lib/env";

export class ImageUploadError extends DomainError<ImageUploadErrorCode> {}

/** Photos are shown at most this wide (a full-width hero on a computer). */
const MAX_DIMENSION = 2000;
const FILE_NAME = /^[a-z0-9-]+\.webp$/;
/** A small compressed file can decode to a huge bitmap: refuse anything above ~50 megapixels. */
const MAX_INPUT_PIXELS = 50_000_000;

function uploadDir() {
  return path.resolve(env().UPLOAD_DIR);
}

/**
 * Stores an uploaded photo: turned the right way up, resized, converted to WebP
 * and stripped of its metadata (a phone photo carries its GPS position). The
 * original is not kept. Returns the URL to save in the guidebook or the extra.
 */
export async function storeImage(file: File): Promise<{ url: string; width: number; height: number }> {
  if (!(IMAGE_UPLOAD_TYPES as readonly string[]).includes(file.type)) throw new ImageUploadError("IMAGE_TYPE");
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) throw new ImageUploadError("IMAGE_TOO_LARGE");

  let output: { data: Buffer; info: OutputInfo };
  try {
    output = await sharp(Buffer.from(await file.arrayBuffer()), { animated: false, limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new ImageUploadError("IMAGE_UNREADABLE");
  }

  const name = `${randomUUID()}.webp`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), name), output.data);
  return { url: `${UPLOADED_IMAGE_PREFIX}${name}`, width: output.info.width, height: output.info.height };
}

/** Reads a stored photo. The name is checked against a strict pattern: no path can escape the folder. */
export async function readImage(name: string): Promise<Buffer> {
  if (!FILE_NAME.test(name)) throw new NotFoundError();
  try {
    return await readFile(path.join(uploadDir(), name));
  } catch {
    throw new NotFoundError();
  }
}
