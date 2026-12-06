"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { upsertReadinessCheckin } from "../../service/gym/readiness";
import { upsertReadinessCheckinSchema } from "../../validation/gym/readiness";

export type UpsertReadinessCheckinState = ActionState;

/**
 * Form fields: `date`, `sleepQuality`, `energy`, `soreness`, `stress`,
 * `motivation` (each 1–5; soreness and stress 5 = worst), optional `note`.
 */
export const upsertReadinessCheckinAction = defineFormAction(
  upsertReadinessCheckinSchema,
  ({ date, ...checkin }) => {
    upsertReadinessCheckin(date, checkin);
  },
  { name: "health:upsert-readiness-checkin" },
);
