import type { SearchResult } from "@/types/search";
import {
  searchFixturesByName,
  searchFloorsByName,
  searchFurnitureByName,
  searchLightFixturesByName,
  searchOpeningsByNotes,
  searchProjectsByName,
  searchRoomsByName,
  searchStairsByName,
  searchWallStyles,
} from "../db/queries/search";

/** The house planner is one page, so every house result opens it. */
const HOUSE_HREF = "/house";

export function searchHouse(query: string): SearchResult[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const results: SearchResult[] = [];
  const add = (type: string, id: number, label: string, subtitle?: string) =>
    results.push({ type, id, label, subtitle, href: HOUSE_HREF });

  for (const p of searchProjectsByName(trimmed)) add("house_project", p.id, p.name);
  for (const f of searchFloorsByName(trimmed)) add("house_floor", f.id, f.name);
  for (const r of searchRoomsByName(trimmed)) add("room", r.id, r.name, r.type);
  for (const f of searchFurnitureByName(trimmed)) add("house_furniture", f.id, f.name);
  for (const f of searchFixturesByName(trimmed)) add("house_fixture", f.id, f.name);
  for (const o of searchOpeningsByNotes(trimmed)) add("house_opening", o.id, o.notes ?? "", o.type);
  for (const s of searchStairsByName(trimmed)) add("house_stairs", s.id, s.name);
  for (const w of searchWallStyles(trimmed)) {
    add("house_wall_style", w.id, w.notes ?? w.color ?? "", `${w.wall} wall · ${w.style}`);
  }
  for (const l of searchLightFixturesByName(trimmed)) add("house_light", l.id, l.name, l.type);

  return results;
}
