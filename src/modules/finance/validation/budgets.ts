import { z } from "zod";
import { zId, zIsoDate, zPositiveAmountAnyCurrency } from "@/lib/validation";
import { CURRENCIES } from "../db/schema/currency";

export const budgetSchema = z.object({
  categoryId: zId,
  monthlyLimit: zPositiveAmountAnyCurrency,
  currency: z.enum(CURRENCIES).optional(),
  effectiveFrom: zIsoDate,
});
