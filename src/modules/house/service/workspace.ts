import { getProjectByIdRow, listProjects } from "../db/queries/projects";
import { buildHouseModel, type HouseModel } from "./model";
import { loadRows } from "./rows";

/** `{ parentId: rows }`, with an entry (possibly empty) for every parent. */
function groupBy<T>(parents: { id: number }[], rows: T[], parentId: (row: T) => number) {
  const groups: Record<number, T[]> = Object.fromEntries(parents.map((p) => [p.id, []]));
  for (const row of rows) groups[parentId(row)]?.push(row);
  return groups;
}

/** Everything the house page shows. The number of queries doesn't depend on how much there is. */
export function getHouseWorkspace() {
  const projects = listProjects();
  const rows = loadRows(projects.map((p) => p.id));
  const { floorRows, roomRows } = rows;

  const floorsByProject = groupBy(projects, floorRows, (f) => f.projectId);
  const roomsByFloor = groupBy(floorRows, roomRows, (r) => r.floorId);
  const openingsByRoom = groupBy(roomRows, rows.openingRows, (o) => o.roomId);
  const fixturesByFloor = groupBy(floorRows, rows.fixtureRows, (f) => f.floorId);
  const stairsByProject = groupBy(projects, rows.stairRows, (s) => s.projectId);
  const wallStylesByRoom = groupBy(roomRows, rows.wallStyleRows, (w) => w.roomId);
  const furnitureByRoom = groupBy(roomRows, rows.furnitureRows, (f) => f.roomId);
  const lightFixturesByRoom = groupBy(roomRows, rows.lightFixtureRows, (l) => l.roomId);

  const modelByProject: Record<number, HouseModel> = Object.fromEntries(
    projects.map((project) => {
      const floors = floorsByProject[project.id];
      const rooms = floors.flatMap((f) => roomsByFloor[f.id]);
      return [
        project.id,
        buildHouseModel({
          project,
          floorRows: floors,
          roomRows: rooms,
          openingRows: rooms.flatMap((r) => openingsByRoom[r.id]),
          fixtureRows: floors.flatMap((f) => fixturesByFloor[f.id]),
          stairRows: stairsByProject[project.id],
          wallStyleRows: rooms.flatMap((r) => wallStylesByRoom[r.id]),
          furnitureRows: rooms.flatMap((r) => furnitureByRoom[r.id]),
          lightFixtureRows: rooms.flatMap((r) => lightFixturesByRoom[r.id]),
        }),
      ];
    }),
  );

  return {
    projects,
    floorsByProject,
    roomsByFloor,
    openingsByRoom,
    fixturesByFloor,
    stairsByProject,
    wallStylesByRoom,
    furnitureByRoom,
    lightFixturesByRoom,
    modelByProject,
  };
}

export type HouseWorkspaceData = ReturnType<typeof getHouseWorkspace>;

export function getHouseModel(projectId: number): HouseModel | null {
  const project = getProjectByIdRow(projectId);
  return project ? buildHouseModel({ project, ...loadRows([projectId]) }) : null;
}
