"use server";

import { z } from "zod";
import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { dismissInsightById } from "../../service/domain/insights/engine";

export type DismissInsightState = ActionState;

export const dismissInsightAction = defineFormAction(
  z.object({ id: z.string({ error: "Invalid insight" }).min(1, "Invalid insight") }),
  ({ id }) => {
    dismissInsightById(id);
  },
  { name: "finance:dismiss-insight" },
);
