export const HEALTH_METRIC_TYPES = ["weight", "sleep_hours", "exercise_minutes", "custom"] as const;
export type HealthMetricType = (typeof HEALTH_METRIC_TYPES)[number];

export const DEFAULT_UNITS: Record<HealthMetricType, string> = {
  weight: "kg",
  sleep_hours: "hours",
  exercise_minutes: "min",
  custom: "",
};

export * from "./gym-types";
