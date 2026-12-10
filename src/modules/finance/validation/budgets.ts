import { z } from "zod";
import { zId, zIsoDate, zPositiveAmount } from "@/lib/validation";
import { CURRENCIES } from "../db/schema/currency";

export const budgetSchema = z.object({
  categoryId: zId,
  monthlyLimit: zPositiveAmount,
  currency: z.enum(CURRENCIES).optional(),
  effectiveFrom: zIsoDate,
});
