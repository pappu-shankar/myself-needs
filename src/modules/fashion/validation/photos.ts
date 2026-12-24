import { z } from "zod";
import { MAX_PHOTO_UPLOAD_BYTES, PHOTO_TOO_LARGE_MESSAGE } from "@/lib/upload-limits";
import { PHOTO_MIME_TYPES } from "../contracts";

/** Under the Server Action body limit, so a too-large photo gets this message, not a generic error. */
export const MAX_PHOTO_BYTES = MAX_PHOTO_UPLOAD_BYTES;
export const PHOTO_TOO_LARGE = PHOTO_TOO_LARGE_MESSAGE;

const dimension = z.coerce
  .number({ error: "Missing photo dimensions" })
  .positive("Missing photo dimensions");

export const uploadPhotoSchema = z.object({
  photo: z
    .instanceof(File, { error: "Choose a photo to upload" })
    .refine(
      (file) => (PHOTO_MIME_TYPES as readonly string[]).includes(file.type),
      "Photo must be a JPEG, PNG, or WebP image",
    )
    .refine((file) => file.size <= MAX_PHOTO_BYTES, PHOTO_TOO_LARGE),
  widthPx: dimension,
  heightPx: dimension,
});

export const skinToneSchema = z.object({
  photoId: z.coerce.number().int(),
  labL: z.coerce.number(),
  labA: z.coerce.number(),
  labB: z.coerce.number(),
});
