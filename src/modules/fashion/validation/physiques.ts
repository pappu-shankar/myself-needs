import { z } from "zod";

const INVALID = "Invalid physique summary";

const requiredText = z.string({ error: INVALID }).min(1, INVALID);

const jsonText = requiredText.refine((text) => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}, INVALID);

export const savePhysiqueSchema = z.object({
  photoId: z.coerce.number({ error: INVALID }).int(INVALID),
  ratiosJson: jsonText,
  categoriesJson: jsonText,
  description: requiredText,
});
