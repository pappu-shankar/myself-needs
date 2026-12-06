"use server";

import { defineAction } from "@/modules/core/action/define-action";
import { dismissGymInsight } from "../../service/gym/insights-store";
import { dismissGymInsightSchema } from "../../validation/gym/insights";

export const dismissGymInsightAction = defineAction(
  dismissGymInsightSchema,
  ({ id }) => {
    dismissGymInsight(id);
  },
  { name: "health:dismiss-gym-insight" },
);
