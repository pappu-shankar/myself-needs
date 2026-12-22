import { z } from "zod";
import { PHOTO_POSES } from "../../gym-types";
import { MAX_PHOTO_BYTES, PROGRESS_PHOTO_MIME_TYPES } from "../../service/gym/progress-photos";

export const addProgressPhotoSchema = z.object({
  date: z.iso.date(),
  pose: z.enum(PHOTO_POSES),
  imageBase64: z.string().max(Math.ceil((MAX_PHOTO_BYTES * 4) / 3) + 8),
  mimeType: z.enum(PROGRESS_PHOTO_MIME_TYPES),
  width: z.number().int(),
  height: z.number().int(),
  landmarks: z
    .array(z.tuple([z.number(), z.number(), z.number()]))
    .length(33)
    .nullable(),
  note: z.string().max(500).optional(),
});

export const updateProgressPhotoNoteSchema = z.object({
  id: z.number().int().positive(),
  note: z.string().max(500).nullable(),
});

export const deleteProgressPhotoSchema = z.object({ id: z.number().int().positive() });
