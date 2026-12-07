import { z } from "zod";
import { zId } from "@/lib/validation";
import { WALL_SIDES, WALL_STYLES } from "../types";
import { zNullablePositive, zNullableString } from "./fields";

export const wallStyleSchema = z.object({
  roomId: zId,
  wall: z.enum(WALL_SIDES),
  style: z.enum(WALL_STYLES),
  railingHeight: zNullablePositive,
  color: zNullableString,
  notes: zNullableString,
});

export const wallStyleUpdateSchema = wallStyleSchema.extend({ id: zId });
