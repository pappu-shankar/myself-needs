import { z } from "zod";
import { PHOTO_MIME_TYPES } from "../contracts";

export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
export const PHOTO_TOO_LARGE = "Photo must be under 15 MB";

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
