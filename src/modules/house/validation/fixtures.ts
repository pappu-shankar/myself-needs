import { z } from "zod";
import { zId } from "@/lib/validation";
import { FIXTURE_CATEGORIES } from "../types";
import { zCoordinate, zName, zNullableString } from "./fields";

export const fixtureSchema = z.object({
  floorId: zId,
  name: zName,
  category: z.enum(FIXTURE_CATEGORIES),
  x: zCoordinate,
  z: zCoordinate,
  notes: zNullableString,
});

export const fixtureUpdateSchema = fixtureSchema.extend({ id: zId });
