import { z } from "zod";
import { zId } from "@/lib/validation";
import { MATERIAL_FINISHES, ROOM_TYPES } from "../types";
import { zCoordinate, zName, zNullablePositive, zNullableString, zSize } from "./fields";

export const roomSchema = z.object({
  floorId: zId,
  name: zName,
  type: z.enum(ROOM_TYPES),
  x: zCoordinate,
  z: zCoordinate,
  width: zSize,
  depth: zSize,
  wallHeight: zNullablePositive,
  color: zNullableString,
  material: z
    .enum(MATERIAL_FINISHES)
    .optional()
    .transform((value) => value ?? null),
  notes: zNullableString,
});

export const roomUpdateSchema = roomSchema.extend({ id: zId });
