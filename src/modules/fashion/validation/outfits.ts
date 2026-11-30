import { z } from "zod";

const HEX_MESSAGE = "Must be a hex color like #d4a373";
const hexColor = z.string({ error: HEX_MESSAGE }).regex(/^#[0-9a-fA-F]{6}$/, HEX_MESSAGE);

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
