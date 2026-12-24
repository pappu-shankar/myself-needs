/**
 * Read-side composition for the gym pages: gathers rows from the data
 * services and runs them through the pure engine. Nothing here is stored —
 * see "Derived, never stored" in docs/prd/health/gym.md.
 */

export { getReadiness, loadContext, type ReadinessOverview } from "./analytics-core";
export { getGymStats, getRecentRecords, STATS_RANGES, type GymStats } from "./analytics-stats";
export {
  getExerciseOverview,
  getTrainingMaxSuggestion,
  getTrainingMaxSuggestions,
  getWorkoutSummary,
  type ExerciseOverview,
  type WorkoutSummary,
} from "./analytics-exercises";
export { getBodyOverview, type BodyOverview } from "./analytics-body";
