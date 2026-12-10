"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { addWarmupSets, startWorkout } from "../../service/gym/session-plan";
import { startWorkoutSchema, addWarmupSetsSchema } from "../../validation/gym/session";

export type StartWorkoutState = ActionState<{ id: number }>;

/** Opens today's (or an empty) session; the client navigates to /health/gym/workout on success. */
export const startWorkoutAction = defineFormAction(
  startWorkoutSchema,
  (input) => ({ id: startWorkout(input).id }),
  { name: "health:start-workout" },
);

export const addWarmupSetsAction = defineAction(
  addWarmupSetsSchema,
  ({ entryId }) => ({ added: addWarmupSets(entryId) }),
  { name: "health:add-warmup-sets" },
);
