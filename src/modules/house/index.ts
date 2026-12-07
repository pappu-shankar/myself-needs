import "server-only";
/** Public surface — the only thing other modules/app routes may import from `house`. */
export { getProjects, getProject, createProject, updateProject } from "./service/projects";
export { getFloorsForProject, getFloor, createFloor, updateFloor } from "./service/floors";
export { getRoomsForFloor, getRoom, createRoom, updateRoom } from "./service/rooms";
export { getOpeningsForRoom, getOpening, createOpening, updateOpening } from "./service/openings";
export { getStairsForProject, getStair, createStair, updateStair } from "./service/stairs";
export { getFixturesForFloor, getFixture, createFixture, updateFixture } from "./service/fixtures";
export {
  getWallStylesForRoom,
  getWallStyle,
  createWallStyle,
  updateWallStyle,
} from "./service/wall-styles";
export {
  getFurnitureForRoom,
  getFurnitureItem,
  createFurniture,
  updateFurniture,
} from "./service/furniture";
export {
  getLightFixturesForRoom,
  getLightFixture,
  createLightFixture,
  updateLightFixture,
} from "./service/light-fixtures";
export {
  type HouseModel,
  type FloorModel,
  type RoomModel,
  type OpeningModel,
  type StairModel,
  type FixtureModel,
  type WallStyleModel,
  type FurnitureModel,
  type LightFixtureModel,
  type Footprint,
} from "./service/model";
export { getHouseModel, getHouseWorkspace, type HouseWorkspaceData } from "./service/workspace";
export { searchHouse } from "./service/search";
export { addProjectAction, updateProjectAction } from "./actions/projects";
export { addFloorAction, updateFloorAction } from "./actions/floors";
export { addRoomAction, updateRoomAction } from "./actions/rooms";
export { addOpeningAction, updateOpeningAction } from "./actions/openings";
export { addStairAction, updateStairAction } from "./actions/stairs";
export { addFixtureAction, updateFixtureAction } from "./actions/fixtures";
export { addWallStyleAction, updateWallStyleAction } from "./actions/wall-styles";
export { addFurnitureAction, updateFurnitureAction } from "./actions/furniture";
export { addLightFixtureAction, updateLightFixtureAction } from "./actions/light-fixtures";
export * from "./types";
