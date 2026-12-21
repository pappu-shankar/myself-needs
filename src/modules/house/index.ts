import "server-only";
/** Public surface — the only thing other modules/app routes may import from `house`. */
export {
  type HouseModel,
  type RoomModel,
  type OpeningModel,
  type StairModel,
  type FixtureModel,
  type FurnitureModel,
  type LightFixtureModel,
} from "./service/model";
export { getHouseWorkspace } from "./service/workspace";
export { searchHouse } from "./service/search";
export * from "./types";
