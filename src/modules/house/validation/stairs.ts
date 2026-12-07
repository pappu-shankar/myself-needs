import { z } from "zod";
import { zId } from "@/lib/validation";
import { STAIR_RAILING_SIDES } from "../types";
import { zCoordinate, zName, zNullablePositive, zNullableString, zSize } from "./fields";

export const stairSchema = z.object({
  projectId: zId,
  fromFloorId: zId,
  toFloorId: zId,
  name: zName,
  x: zCoordinate,
  z: zCoordinate,
  width: zSize,
  run: zSize,
  rotationDegrees: z.coerce.number().default(0),
  railingSide: z.enum(STAIR_RAILING_SIDES).default("both"),
  railingHeight: zNullablePositive,
  notes: zNullableString,
});

export const stairUpdateSchema = stairSchema.extend({ id: zId });
