"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import {
  clearScheduleOverride,
  setScheduleOverride,
  setWeekdayRoutine,
} from "../../service/gym/schedule";
import {
  setWeekdayRoutineSchema,
  setScheduleOverrideSchema,
  clearScheduleOverrideSchema,
} from "../../validation/gym/schedule";

export type SetWeekdayRoutineState = ActionState;
export type SetScheduleOverrideState = ActionState;

export const setWeekdayRoutineAction = defineFormAction(
  setWeekdayRoutineSchema,
  ({ weekday, routineId }) => {
    setWeekdayRoutine(weekday, routineId);
  },
  { name: "health:gym-set-weekday" },
);

/** Plans a routine on one date, or a rest day when no routine is chosen. */
export const setScheduleOverrideAction = defineFormAction(
  setScheduleOverrideSchema,
  ({ date, routineId, note }) => {
    setScheduleOverride(date, routineId, note ?? null);
  },
  { name: "health:gym-set-override" },
);

export const clearScheduleOverrideAction = defineAction(
  clearScheduleOverrideSchema,
  ({ date }) => {
    clearScheduleOverride(date);
  },
  { name: "health:gym-clear-override" },
);
