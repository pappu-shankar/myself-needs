import type {
  RoomType,
  FixtureCategory,
  FurnitureCategory,
  LightFixtureType,
  MaterialFinish,
} from "@/modules/house/contracts";

/*
 * Tuning values for the 3D view. The hex colours are DATA (the colour a
 * room, a furniture category or a door is drawn in the model), not UI chrome,
 * so they stay literal rather than becoming design tokens.
 */

export const WALL_THICKNESS = 0.15;
export const DEFAULT_ROOF_PITCH_DEGREES = 30;
export const ROOF_OVERHANG = 0.3;
export const DEFAULT_DOOR_HEIGHT = 2.1;
export const DEFAULT_DOOR_SILL = 0;
export const DEFAULT_WINDOW_HEIGHT = 1.2;
export const DEFAULT_WINDOW_SILL = 0.9;
export const OPENING_PANEL_THICKNESS = 0.03;
export const DEFAULT_RAILING_HEIGHT = 1;
export const RAILING_KICK_HEIGHT = 0.1;
export const RAIL_BAR_THICKNESS = 0.05;
export const RAILING_COLOR = "#6b6b6b";
export const DEFAULT_STAIR_RAILING_HEIGHT = 0.9;
export const DEFAULT_LIGHT_INTENSITY = 0.6;
export const DEFAULT_LIGHT_COLOR = "#fff4d6";
export const LIGHT_FIXTURE_MARKER_RADIUS = 0.08;
export const DEFAULT_LIGHT_HEIGHT: Record<LightFixtureType, number> = {
  ceiling: 2.9,
  wall: 1.6,
  pendant: 2.2,
  floor_lamp: 1.5,
};

/**
 * Shared PBR-ish material tuning so surfaces read as real building materials
 * instead of flat, unlit-looking color swatches — painted walls/roof stay
 * matte, railings/rails read as brushed metal. No textures, just
 * roughness/metalness on the existing `meshStandardMaterial`s.
 */
export const WALL_MATERIAL_PROPS = { roughness: 0.85, metalness: 0.05 };
export const ROOF_MATERIAL_PROPS = { roughness: 0.9, metalness: 0 };
export const STAIR_MATERIAL_PROPS = { roughness: 0.75, metalness: 0.1 };
export const RAILING_MATERIAL_PROPS = { roughness: 0.35, metalness: 0.7 };
export const FIXTURE_MATERIAL_PROPS = { roughness: 0.6, metalness: 0.2 };
export const FURNITURE_MATERIAL_PROPS = { roughness: 0.7, metalness: 0.05 };

/**
 * User-selectable finish, applied instead of the fixed per-family constants
 * above when a room/furniture item has a `material` set. Still no
 * textures/HDRI — just a different roughness/metalness preset on the same
 * `meshStandardMaterial`. See docs/prd/house.md.
 */
export const MATERIAL_PRESETS: Record<MaterialFinish, { roughness: number; metalness: number }> = {
  matte: { roughness: 0.95, metalness: 0 },
  satin: { roughness: 0.55, metalness: 0.05 },
  gloss: { roughness: 0.15, metalness: 0.05 },
  metal: { roughness: 0.3, metalness: 0.9 },
};

export const ROOM_TYPE_COLORS: Record<RoomType, string> = {
  bedroom: "#c9ada7",
  bathroom: "#a2d2ff",
  kitchen: "#ffd6a5",
  living: "#caffbf",
  dining: "#fdffb6",
  hallway: "#e0e0e0",
  garage: "#bdbdbd",
  balcony: "#b8e0d2",
  other: "#d4d4d8",
};

export const OPENING_COLORS = { door: "#8d5a3b", window: "#7fd8f0" };

export const FIXTURE_CATEGORY_COLORS: Record<FixtureCategory, string> = {
  water_inlet: "#4ea8de",
  sump: "#3a6ea5",
  septic_tank: "#6b705c",
  overhead_tank: "#48cae4",
  drain_outlet: "#5c4033",
  electrical_panel: "#f4a261",
  other: "#adb5bd",
};

export const FURNITURE_CATEGORY_COLORS: Record<FurnitureCategory, string> = {
  bed: "#e8c1a0",
  sofa: "#8a7e72",
  table: "#a47551",
  chair: "#6f5a44",
  wardrobe: "#54402e",
  desk: "#8d6748",
  tv_unit: "#333333",
  other: "#9a9a9a",
};

export const ROOF_COLOR = "#8d6a52";
