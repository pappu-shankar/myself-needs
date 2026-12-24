import { z } from "zod";
import { zHexColor } from "@/lib/validation";

const hexColor = zHexColor("Must be a hex color like #d4a373");

export const saveOutfitSchema = z.object({
  photoId: z.coerce.number().int(),
  name: z.string({ error: "Name is required" }).min(1, "Name is required"),
  shirtColorHex: hexColor,
  pantsColorHex: hexColor,
  note: z.string().optional(),
});

export const deleteOutfitSchema = z.object({
  id: z.coerce.number({ error: "Invalid outfit" }).int("Invalid outfit"),
});
