/**
 * The client-safe half of the `health` module: types, constants and pure functions.
 * Nothing here may reach the database, Next.js server APIs or Node.
 */
export { bmi, bmiCategory, bodyFatCategory, navyBodyFat } from "./engine/body-composition";
export type { BmiCategory, BodyFatCategory } from "./engine/body-composition";
export {
  ACTIVITY_LEVELS,
  GOALS,
  bmr,
  healthyWeightRange,
  idealWeights,
  katchMcArdle,
  macroSplit,
  tdee,
} from "./engine/nutrition";
export type { ActivityLevelId, GoalId, IdealWeights, MacroSplit } from "./engine/nutrition";
export { weekStartOf } from "./engine/calendar";
export { REP_CAP, estimate1rm, isWorkSet, repMaxTable } from "./engine/e1rm";
export { toScale } from "./engine/effort";
export type { EffortHistogramBin, WeeklyEffort } from "./engine/effort";
export type { AcwrZone } from "./engine/load";
export type { MuscleLevel } from "./engine/muscles";
export { muscleLevels, muscleLoad, musclesOf, primaryMuscleOf } from "./engine/muscles";
export { nearestLoadable, platesPerSide } from "./engine/plates";
export { newRecords } from "./engine/records";
export { RPE_STEPS, RTS_PERCENT_CHART, loadForRpe, percentOf1rm } from "./engine/rpe";
export { LIFTS } from "./engine/strength";
export type {
  BodyComposition,
  EntryTarget,
  ExerciseSession,
  MuscleVolume,
  PersonalRecord,
  PlannedSet,
  SetRecord,
  StrengthLevel,
  StrengthStandard,
  VolumeLandmark,
  VolumeStatus,
} from "./engine/types";
export {
  formatDuration,
  formatKg,
  formatPace,
  formatWeight,
  fromDisplayWeight,
  kgToLb,
  lbToKg,
  paceSecPerKm,
  roundTo,
  smallestStepKg,
  speedKmh,
  toDisplayWeight,
} from "./engine/units";
export type { WeeklyTonnage } from "./engine/volume";
export { DEFAULT_LANDMARKS } from "./engine/volume";
export { warmupSets } from "./engine/warmup";
export {
  TM_FACTOR,
  WENDLER_WEEKS,
  suggestTrainingMax,
  tmIncrementKg,
  wendlerSets,
} from "./engine/wendler";
export type { WendlerWeek } from "./engine/wendler";
export { IMPORT_SOURCE_LABELS } from "./gym-types";
export { parseAppleHealthBlob } from "./importers/apple-health";
export { parseBackup, splitBackup } from "./importers/backup";
export type { GymBackupV1 } from "./importers/backup";
export { parseWorkoutCsv } from "./importers/detect";
export { parsePlanFile } from "./importers/plan-file";
export type { ParseResult, PlanFileV1 } from "./importers/types";
export { ImportFormatError } from "./importers/validate";
export type {
  CameraMovement,
  E1rmFormula,
  EffortScale,
  ExerciseMode,
  HealthMetricType,
  LoadingScheme,
  MeasurementSite,
  Muscle,
  PhotoPose,
  ProgramKind,
  ProgressionPolicy,
  ReadinessBand,
  ReadinessField,
  SetKind,
  Sex,
  TrackedBy,
  WeightUnit,
} from "./types";
export {
  BODY_PARTS,
  CAMERA_MOVEMENTS,
  CAMERA_MOVEMENT_LABELS,
  DEFAULT_UNITS,
  E1RM_FORMULAS,
  EFFORT_SCALES,
  EXERCISE_MODES,
  EXERCISE_MODE_LABELS,
  HEALTH_METRIC_TYPES,
  LOADING_SCHEMES,
  LOADING_SCHEME_LABELS,
  MEASUREMENT_LABELS,
  MEASUREMENT_SITES,
  MUSCLES,
  MUSCLE_LABELS,
  PHOTO_POSES,
  PHOTO_POSE_LABELS,
  POLICIES_FOR_MODE,
  POLICY_DESCRIPTIONS,
  POLICY_LABELS,
  PROGRAM_KINDS,
  PROGRAM_KIND_LABELS,
  PROGRESSION_POLICIES,
  SET_KINDS,
  SET_KIND_LABELS,
  SEXES,
  WEEKDAY_LABELS,
  WEIGHT_UNITS,
  measurementUnit,
} from "./types";
