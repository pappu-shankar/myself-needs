import type { FurnitureCategory } from "@/modules/house/contracts";

export const FURNITURE_LABELS: Record<FurnitureCategory, string> = {
  bed: "Bed",
  sofa: "Sofa",
  table: "Table",
  chair: "Chair",
  wardrobe: "Wardrobe",
  desk: "Desk",
  tv_unit: "TV unit",
  other: "Other",
};

/** Default size (meters) for a furniture item dropped from the catalog — a starting point, editable afterward like any other furniture. */
export const FURNITURE_DEFAULT_SIZE: Record<
  FurnitureCategory,
  { width: number; depth: number; height: number }
> = {
  bed: { width: 2.0, depth: 1.6, height: 0.5 },
  sofa: { width: 1.8, depth: 0.9, height: 0.8 },
  table: { width: 1.2, depth: 0.8, height: 0.75 },
  chair: { width: 0.5, depth: 0.5, height: 0.9 },
  wardrobe: { width: 1.2, depth: 0.6, height: 2.0 },
  desk: { width: 1.2, depth: 0.6, height: 0.75 },
  tv_unit: { width: 1.5, depth: 0.4, height: 0.5 },
  other: { width: 0.6, depth: 0.6, height: 0.6 },
};

export interface RoomEditableFields {
  id?: number;
  name: string;
  type: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  wallHeight: number | null;
  color: string | null;
  material: string | null;
  notes: string | null;
}

/** Builds the exact FormData shape `roomSchema` (validation/rooms.ts) expects — this is a full replace, not a patch, so every field (including `notes`) must round-trip even when only x/z/width/depth actually changed. */
export function roomFormData(floorId: number, room: RoomEditableFields): FormData {
  const fd = new FormData();
  if (room.id != null) fd.set("id", String(room.id));
  fd.set("floorId", String(floorId));
  fd.set("name", room.name);
  fd.set("type", room.type);
  fd.set("x", String(room.x));
  fd.set("z", String(room.z));
  fd.set("width", String(room.width));
  fd.set("depth", String(room.depth));
  if (room.wallHeight != null) fd.set("wallHeight", String(room.wallHeight));
  if (room.color) fd.set("color", room.color);
  if (room.material) fd.set("material", room.material);
  if (room.notes) fd.set("notes", room.notes);
  return fd;
}

export function furnitureFormData(
  roomId: number,
  item: {
    name: string;
    category: string;
    x: number;
    z: number;
    width: number;
    depth: number;
    height: number;
  },
): FormData {
  const fd = new FormData();
  fd.set("roomId", String(roomId));
  fd.set("name", item.name);
  fd.set("category", item.category);
  fd.set("x", String(item.x));
  fd.set("z", String(item.z));
  fd.set("width", String(item.width));
  fd.set("depth", String(item.depth));
  fd.set("height", String(item.height));
  return fd;
}
