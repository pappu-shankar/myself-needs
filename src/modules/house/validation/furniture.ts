import { z } from "zod";
import { zId } from "@/lib/validation";
import { FURNITURE_CATEGORIES, MATERIAL_FINISHES } from "../types";
import { zCoordinate, zName, zNullableString, zSize, zNullableColor } from "./fields";

export const furnitureSchema = z.object({
  roomId: zId,
  name: zName,
  category: z.enum(FURNITURE_CATEGORIES),
  x: zCoordinate,
  z: zCoordinate,
  width: zSize,
  depth: zSize,
  height: zSize,
  rotationDegrees: z.coerce.number().default(0),
  color: zNullableColor,
  material: z
    .enum(MATERIAL_FINISHES)
    .optional()
    .transform((value) => value ?? null),
  notes: zNullableString,
});

export const furnitureUpdateSchema = furnitureSchema.extend({ id: zId });
