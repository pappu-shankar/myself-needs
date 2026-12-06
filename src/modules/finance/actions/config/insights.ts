"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { setInsightsSettings } from "../../service/config/insights-settings";
import { insightsSettingsSchema } from "../../validation/insights";

export type UpdateInsightsSettingsState = ActionState;

export const updateInsightsSettingsAction = defineFormAction(
  insightsSettingsSchema,
  (input) => {
    setInsightsSettings(input);
  },
  { name: "finance:insights-settings" },
);
