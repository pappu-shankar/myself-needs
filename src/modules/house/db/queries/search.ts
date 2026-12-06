import { or } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { containsText, SEARCH_RESULT_LIMIT } from "@/lib/search-like";
import { projects } from "../schema/projects";
import { floors } from "../schema/floors";
import { rooms } from "../schema/rooms";
import { furniture } from "../schema/furniture";
import { fixtures } from "../schema/fixtures";
import { openings } from "../schema/openings";
import { stairs } from "../schema/stairs";
import { wallStyles } from "../schema/wall-styles";
import { lightFixtures } from "../schema/light-fixtures";

export function searchProjectsByName(query: string) {
  return getDb()
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(or(containsText(projects.name, query), containsText(projects.notes, query)))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchFloorsByName(query: string) {
  return getDb()
    .select({ id: floors.id, name: floors.name })
    .from(floors)
    .where(containsText(floors.name, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchRoomsByName(query: string) {
  return getDb()
    .select({ id: rooms.id, name: rooms.name, type: rooms.type })
    .from(rooms)
    .where(or(containsText(rooms.name, query), containsText(rooms.notes, query)))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchFurnitureByName(query: string) {
  return getDb()
    .select({ id: furniture.id, name: furniture.name })
    .from(furniture)
    .where(or(containsText(furniture.name, query), containsText(furniture.notes, query)))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchFixturesByName(query: string) {
  return getDb()
    .select({ id: fixtures.id, name: fixtures.name })
    .from(fixtures)
    .where(or(containsText(fixtures.name, query), containsText(fixtures.notes, query)))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchOpeningsByNotes(query: string) {
  return getDb()
    .select({ id: openings.id, type: openings.type, notes: openings.notes })
    .from(openings)
    .where(containsText(openings.notes, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchStairsByName(query: string) {
  return getDb()
    .select({ id: stairs.id, name: stairs.name })
    .from(stairs)
    .where(or(containsText(stairs.name, query), containsText(stairs.notes, query)))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchWallStyles(query: string) {
  return getDb()
    .select({
      id: wallStyles.id,
      wall: wallStyles.wall,
      style: wallStyles.style,
      notes: wallStyles.notes,
      color: wallStyles.color,
    })
    .from(wallStyles)
    .where(or(containsText(wallStyles.notes, query), containsText(wallStyles.color, query)))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchLightFixturesByName(query: string) {
  return getDb()
    .select({ id: lightFixtures.id, name: lightFixtures.name, type: lightFixtures.type })
    .from(lightFixtures)
    .where(or(containsText(lightFixtures.name, query), containsText(lightFixtures.notes, query)))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}
