"use server";

import { z } from "zod";
import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import {
  setAllocationTarget,
  setDateOfBirth,
  dismissGettingStartedChecklist,
} from "../../service/config/allocation";

export type SetDateOfBirthState = ActionState;
export type SetAllocationTargetState = ActionState;

/** A blank date clears it. */
export const setDateOfBirthAction = defineFormAction(
  z.object({ dateOfBirth: z.string().optional() }),
  ({ dateOfBirth }) => {
    setDateOfBirth(dateOfBirth ?? null);
  },
  { name: "finance:set-date-of-birth" },
);

export const setAllocationTargetAction = defineFormAction(
  z.object({
    assetClass: z.enum(["equity", "debt", "gold", "cash"]),
    // A blank target means zero.
    targetPercentage: z.preprocess((v) => v ?? 0, z.coerce.number().min(0).max(100)),
  }),
  ({ assetClass, targetPercentage }) => {
    setAllocationTarget(assetClass, targetPercentage);
  },
  { name: "finance:set-allocation-target" },
);

/** No form fields — the "skip" button on the finance hub's getting-started
 * checklist. */
export const dismissGettingStartedAction = defineFormAction(
  z.object({}),
  () => {
    dismissGettingStartedChecklist();
  },
  { name: "finance:dismiss-getting-started" },
);
