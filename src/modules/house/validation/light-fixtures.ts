import { z } from "zod";
import { zId } from "@/lib/validation";
import { LIGHT_FIXTURE_TYPES } from "../types";
import { zCoordinate, zName, zNullablePositive, zNullableString, zNullableColor } from "./fields";

export const lightFixtureSchema = z.object({
  roomId: zId,
  name: zName,
  type: z.enum(LIGHT_FIXTURE_TYPES),
  x: zCoordinate,
  z: zCoordinate,
  height: zNullablePositive,
  color: zNullableColor,
  intensity: zNullablePositive,
  notes: zNullableString,
});

export const lightFixtureUpdateSchema = lightFixtureSchema.extend({ id: zId });
