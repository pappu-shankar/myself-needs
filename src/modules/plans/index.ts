import "server-only";
/** Public surface — the only thing other modules/app routes may import from `plans`. */
export {
  getGoals,
  getActiveGoalsCount,
  getGoalById,
  createGoal,
  setGoalProgress,
  searchPlans,
} from "./service/goals";
export { getTimelineItems } from "./service/timeline";
export {
  addGoalAction,
  type AddGoalState,
  updateGoalProgressAction,
  type UpdateGoalProgressState,
} from "./actions/goals";
export { GOAL_TYPES, GOAL_PRIORITIES } from "./contracts";
export type { Goal, GoalType, GoalPriority } from "./contracts";
