"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { createPhysique } from "../service/physiques";
import { savePhysiqueSchema } from "../validation/physiques";

export type SavePhysiqueState = ActionState;

/** Same lazy-patch pattern as updateSkinToneAction: the physique summary
 * is computed client-side right after pose/segmentation analysis
 * finishes, then persisted here so it doesn't need recomputing on every
 * later visit to this photo's character view. */
export const savePhysiqueAction = defineFormAction(savePhysiqueSchema, (input) => {
  createPhysique(input);
});
