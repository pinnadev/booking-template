import { z } from "zod";

/** Where the app serves uploaded photos. A stored URL is this prefix plus the file name. */
export const UPLOADED_IMAGE_PREFIX = "/api/images/";

export const IMAGE_UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"] as const;
export const MAX_IMAGE_UPLOAD_BYTES = 15 * 1024 * 1024;

/** A photo: one uploaded here, or an absolute https URL (a photo already hosted elsewhere). */
export const imageUrlSchema = z
  .string()
  .refine(
    (value) => /^\/api\/images\/[a-z0-9-]+\.webp$/.test(value) || (URL.canParse(value) && value.startsWith("https://")),
    "Invalid image URL",
  );

export type ImageUploadErrorCode = "IMAGE_TOO_LARGE" | "IMAGE_TYPE" | "IMAGE_UNREADABLE";
