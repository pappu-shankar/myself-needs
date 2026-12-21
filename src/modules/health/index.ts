import "server-only";
/** Public surface — the only thing other modules/app routes may import from `health`. */
export { getMetrics, getMetricTrend, getLatestMetricSummary } from "./service/metrics";
export { getMedications, getTodaysMedications } from "./service/medications";
export { searchHealth } from "./service/search";
export { getTimelineItems } from "./service/gym/timeline";
// --- Gym & training (docs/prd/health/gym.md). Client components import
// actions from ./actions/gym/* directly, never from this barrel.
export {
  listExercises,
  getExercise,
  listEquipmentOptions,
  listBodyParts,
} from "./service/gym/exercises";
export {
  listRoutines,
  listRoutineDetails,
  getRoutine,
  type RoutineDetail,
  type RoutineEntry,
} from "./service/gym/routines";
export { listTemplates, type TemplateSummary } from "./service/gym/templates";
export {
  getWeekSchedule,
  listScheduleOverrides,
  getPlannedRoutineForDate,
  getWeekPlan,
  type WeekScheduleDay,
  type PlannedDay,
} from "./service/gym/schedule";
export { listPrograms, getActiveProgram } from "./service/gym/programs";
export {
  listTrainingMaxHistories,
  latestTrainingMaxes,
  type TrainingMax,
} from "./service/gym/training-maxes";
export { getGymSettings, type GymSettings } from "./service/gym/settings";
export {
  getActiveWorkout,
  listWorkouts,
  type WorkoutSet,
  type WorkoutDetail,
  type WorkoutDetailEntry,
  type WorkoutListRow,
} from "./service/gym/workouts";
export { getRecentSessionsByExercise, type ExerciseHistoryRow } from "./service/gym/history";
export { getLatestBodyweight } from "./service/gym/vitals";
export { type ReadinessCheckin } from "./service/gym/readiness";
export { getLandmarkOverrides } from "./service/gym/landmarks";
export { buildSessionPlan, programContext, type SessionPlan } from "./service/gym/session-plan";
export {
  getGymStats,
  getExerciseOverview,
  getWorkoutSummary,
  getBodyOverview,
  getTrainingMaxSuggestions,
  STATS_RANGES,
  type GymStats,
  type ReadinessOverview,
  type ExerciseOverview,
  type WorkoutSummary,
  type BodyOverview,
} from "./service/gym/analytics";
export { getGymOverview, getGymDashboardSummary } from "./service/gym/overview";
export type { GymInsight } from "./service/gym/insights/types";
export {
  listProgressPhotos,
  getProgressPhotoImage,
  type ProgressPhoto,
} from "./service/gym/progress-photos";
export * from "./types";
