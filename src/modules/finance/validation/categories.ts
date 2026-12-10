import { z } from "zod";
import { zId, zText } from "@/lib/validation";
import { CATEGORY_TYPES } from "../types";

export const categorySchema = z.object({
  name: z.string({ error: "Name is required" }).min(1, "Name is required"),
  type: z.enum(CATEGORY_TYPES),
  parentCategoryId: z.coerce.number().int().optional(),
});

export const editCategorySchema = z.object({
  id: zId,
  name: zText("Name").optional(),
  type: z.enum(CATEGORY_TYPES).optional(),
  /** Sent as the literal string "none" to clear the parent, since an absent
   * field means "unchanged" rather than "no parent". */
  parentCategoryId: z.union([zId, z.literal("none")]).optional(),
});

export const categoryIdSchema = z.object({ id: zId });
