/**
 * The client-safe half of the `house` module: types, constants and pure functions.
 * Nothing here may reach the database, Next.js server APIs or Node.
 */
export type {
  DoorStyle,
  FixtureCategory,
  FurnitureCategory,
  LightFixtureType,
  MaterialFinish,
  OpeningType,
  RoofType,
  RoomType,
  StairRailingSide,
  WallSide,
  WallStyleValue,
  WindowStyle,
} from "./types";
export {
  DOOR_STYLES,
  FIXTURE_CATEGORIES,
  FURNITURE_CATEGORIES,
  LIGHT_FIXTURE_TYPES,
  MATERIAL_FINISHES,
  OPENING_TYPES,
  ROOF_TYPES,
  ROOM_TYPES,
  STAIR_RAILING_SIDES,
  WALL_SIDES,
  WALL_STYLES,
  WINDOW_STYLES,
} from "./types";

// Stateless calculators (docs/prd/house.md "Calculators"): pure maths, no database.
export {
  AREA_UNITS,
  bighaToSqft,
  convertArea,
  formatNumber,
  parseNumber,
  type AreaUnitId,
} from "./service/area";
export {
  computeTiles,
  FT_PER_M,
  SQFT_PER_SQM,
  TILE_PRESETS,
  toFeet,
  type LengthUnit,
  type TileResult,
} from "./service/tiles";
export { computePaint, TIN_SIZES_LITRES, type PaintResult } from "./service/paint";
export {
  CONCRETE_GRADES,
  computeConcrete,
  type ConcreteGradeId,
  type ConcreteResult,
  type ThicknessUnit,
} from "./service/concrete";
