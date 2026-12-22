/**
 * The client-safe half of the `fashion` module: types, constants and pure functions.
 * Nothing here may reach the database, Next.js server APIs or Node.
 */
export { labToHex, scoreContrast } from "./service/lab-color";
export type { LabColor } from "./service/lab-color";

export const PHOTO_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type PhotoMimeType = (typeof PHOTO_MIME_TYPES)[number];

export const GARMENT_CATEGORIES = ["shirt", "pants"] as const;
export type GarmentCategory = (typeof GARMENT_CATEGORIES)[number];

/** How a chosen garment color reads against the photo's sampled skin tone —
 * see service/lab-color.ts's scoreContrast(). */
export const CONTRAST_VERDICTS = ["pops", "washed_out", "neutral"] as const;
export type ContrastVerdict = (typeof CONTRAST_VERDICTS)[number];
