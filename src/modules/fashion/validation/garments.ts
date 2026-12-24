import { z } from "zod";
import { zHexColor } from "@/lib/validation";
import { GARMENT_CATEGORIES } from "../contracts";
import { MAX_PHOTO_BYTES, PHOTO_TOO_LARGE } from "./photos";

export const uploadGarmentSchema = z.object({
  photo: z
    .instanceof(File, { error: "Choose a garment photo to upload" })
    .refine((file) => file.size <= MAX_PHOTO_BYTES, PHOTO_TOO_LARGE),
  category: z.enum(GARMENT_CATEGORIES),
  representativeColorLabL: z.coerce.number(),
  representativeColorLabA: z.coerce.number(),
  representativeColorLabB: z.coerce.number(),
  representativeColorHex: zHexColor(),
});

export const deleteGarmentSchema = z.object({
  id: z.coerce.number({ error: "Invalid garment" }).int("Invalid garment"),
});
