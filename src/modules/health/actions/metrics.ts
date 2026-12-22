"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { createMetric } from "../service/metrics";
import { DEFAULT_UNITS, type HealthMetricType } from "../types";
import { metricSchema } from "../validation/metrics";

const TYPE_LABELS: Record<HealthMetricType, string> = {
  weight: "Weight",
  sleep_hours: "Sleep",
  exercise_minutes: "Exercise",
  custom: "Custom",
};

export type AddMetricState = ActionState;

export const addMetricAction = defineFormAction(
  metricSchema,
  ({ type, date, label, value, note }) => {
    createMetric({
      type,
      date,
      label: type === "custom" ? (label ?? "Custom") : TYPE_LABELS[type],
      value: value ?? null,
      unit: DEFAULT_UNITS[type] || null,
      note: note ?? null,
    });
  },
  { name: "health:add-metric", idempotent: true },
);
