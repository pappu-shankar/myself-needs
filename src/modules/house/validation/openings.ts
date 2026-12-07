import { z } from "zod";
import { zId } from "@/lib/validation";
import { DOOR_STYLES, OPENING_TYPES, WALL_SIDES, WINDOW_STYLES } from "../types";
import { zCoordinate, zNullableNumber, zNullablePositive, zNullableString, zSize } from "./fields";

const fields = z.object({
  roomId: zId,
  wall: z.enum(WALL_SIDES),
  type: z.enum(OPENING_TYPES),
  style: z
    .enum([...DOOR_STYLES, ...WINDOW_STYLES])
    .optional()
    .transform((value) => value ?? null),
  offset: zCoordinate,
  width: zSize,
  height: zNullablePositive,
  sillHeight: zNullableNumber,
  notes: zNullableString,
});

/** A style is only valid for its own opening type. */
function styleMatchesType({ type, style }: z.output<typeof fields>): boolean {
  const styles: readonly string[] = type === "door" ? DOOR_STYLES : WINDOW_STYLES;
  return !style || styles.includes(style);
}

const styleMismatch = { message: "Style doesn't match the opening type", path: ["style"] };

export const openingSchema = fields.refine(styleMatchesType, styleMismatch);

export const openingUpdateSchema = fields
  .extend({ id: zId })
  .refine(styleMatchesType, styleMismatch);
