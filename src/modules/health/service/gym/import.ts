/**
 * Importing and exporting gym data: workout history from other apps (matched
 * onto the catalog by name, unknown names become custom exercises so nothing is
 * dropped), body weight, shareable plan files and the full gym backup. Every
 * import is idempotent — re-running a file adds nothing new. The parsers in
 * importers/ run in the browser; this layer only sees their normalized output.
 * See docs/prd/health/gym.md.
 */

export { importWeighIns, importWorkouts } from "./import-history";
export { exportPlanFile, importPlanFile } from "./import-plans";
export { exportBackup, importBackup } from "./import-backup";
