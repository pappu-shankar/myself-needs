"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { createGarment, deleteGarment } from "../service/garments";
import { deleteGarmentSchema, uploadGarmentSchema } from "../validation/garments";

export type UploadGarmentState = ActionState<{ garmentId: number }>;

/**
 * Unlike uploadPhotoAction, this doesn't need a follow-up action for the
 * representative color the way skin tone does — extracting a garment's
 * color is cheap synchronous canvas math (client/garment-color.ts) with no
 * async model-loading dependency, so it's computed and submitted in the
 * same request as the file.
 */
export const uploadGarmentAction = defineFormAction(uploadGarmentSchema, async (input) => {
  const created = createGarment({
    bytes: Buffer.from(await input.photo.arrayBuffer()),
    originalName: input.photo.name || null,
    category: input.category,
    representativeColor: {
      l: input.representativeColorLabL,
      a: input.representativeColorLabA,
      b: input.representativeColorLabB,
      hex: input.representativeColorHex,
    },
  });
  return { garmentId: created.id };
});

export type DeleteGarmentState = ActionState;

export const deleteGarmentAction = defineFormAction(deleteGarmentSchema, ({ id }) => {
  deleteGarment(id);
});
