import { z } from "zod";
import { zId } from "@/lib/validation";
import { zName, zSize } from "./fields";

export const floorSchema = z.object({
  projectId: zId,
  name: zName,
  level: z.coerce.number().int().default(0),
  floorHeight: zSize,
});

export const floorUpdateSchema = floorSchema.extend({ id: zId });
