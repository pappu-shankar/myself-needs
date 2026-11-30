import { listFloorsForProjects } from "../db/queries/floors";
import { listRoomsForFloors } from "../db/queries/rooms";
import { listOpeningsForRooms } from "../db/queries/openings";
import { listStairsForProjects } from "../db/queries/stairs";
import { listFixturesForFloors } from "../db/queries/fixtures";
import { listWallStylesForRooms } from "../db/queries/wall-styles";
import { listFurnitureForRooms } from "../db/queries/furniture";
import { listLightFixturesForRooms } from "../db/queries/light-fixtures";
import type { getProjectByIdRow } from "../db/queries/projects";

/** Every row belonging to the given projects, in one query per table. */
export function loadRows(projectIds: number[]) {
  const floorRows = listFloorsForProjects(projectIds);
  const floorIds = floorRows.map((f) => f.id);
  const roomRows = listRoomsForFloors(floorIds);
  const roomIds = roomRows.map((r) => r.id);

  return {
    floorRows,
    roomRows,
    openingRows: listOpeningsForRooms(roomIds),
    fixtureRows: listFixturesForFloors(floorIds),
    stairRows: listStairsForProjects(projectIds),
    wallStyleRows: listWallStylesForRooms(roomIds),
    furnitureRows: listFurnitureForRooms(roomIds),
    lightFixtureRows: listLightFixturesForRooms(roomIds),
  };
}

export type Rows = ReturnType<typeof loadRows>;

export type ProjectRows = Rows & {
  project: NonNullable<ReturnType<typeof getProjectByIdRow>>;
};
