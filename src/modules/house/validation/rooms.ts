import { z } from "zod";
import { zId } from "@/lib/validation";
import { MATERIAL_FINISHES, ROOM_TYPES } from "../types";
import {
  zCoordinate,
  zName,
  zNullablePositive,
  zNullableString,
  zSize,
  zNullableColor,
} from "./fields";

export const roomSchema = z.object({
  floorId: zId,
  name: zName,
  type: z.enum(ROOM_TYPES),
  x: zCoordinate,
  z: zCoordinate,
  width: zSize,
  depth: zSize,
  wallHeight: zNullablePositive,
  color: zNullableColor,
  material: z
    .enum(MATERIAL_FINISHES)
    .optional()
    .transform((value) => value ?? null),
  notes: zNullableString,
});

export const roomUpdateSchema = roomSchema.extend({ id: zId });

/** A move or resize on the plan: the rest of the row is left as stored. */
export const roomGeometrySchema = z.object({
  id: zId,
  x: zCoordinate,
  z: zCoordinate,
  width: zSize,
  depth: zSize,
});
