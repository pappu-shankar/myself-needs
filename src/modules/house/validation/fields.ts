import { z } from "zod";

/**
 * Field types shared by the house forms. Blank inputs arrive as `undefined` (see
 * `formDataToObject`), and every save replaces the whole row, so an omitted
 * optional field becomes `null` rather than "leave as is".
 */

export const zName = z.string({ error: "Name is required" }).min(1, "Name is required");

export const zNullableString = z
  .string()
  .optional()
  .transform((value) => value ?? null);

export const zNullableNumber = z.coerce
  .number()
  .optional()
  .transform((value) => value ?? null);

export const zNullablePositive = z.coerce
  .number()
  .positive()
  .optional()
  .transform((value) => value ?? null);

/** A position on a plan; blank means the origin. */
export const zCoordinate = z.coerce.number().default(0);

/** A required dimension; blank counts as zero, so it gets the same message. */
export const zSize = z.coerce.number().positive("Must be greater than 0").prefault(0);
