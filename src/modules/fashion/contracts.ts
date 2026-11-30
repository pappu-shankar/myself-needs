/**
 * The client-safe half of the `fashion` module: types, constants and pure functions.
 * Nothing here may reach the database, Next.js server APIs or Node.
 */
export { labToHex, scoreContrast } from "./service/lab-color";
export type { LabColor } from "./service/lab-color";
export type { ContrastVerdict, GarmentCategory } from "./types";
export { GARMENT_CATEGORIES } from "./types";
