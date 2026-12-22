import {
  insertLightFixture,
  updateLightFixtureRow,
  type NewLightFixture,
} from "../db/queries/light-fixtures";
import { requireUpdated } from "./guards";

export function createLightFixture(entry: NewLightFixture) {
  return insertLightFixture(entry);
}

export function updateLightFixture(id: number, entry: Partial<NewLightFixture>) {
  return requireUpdated(updateLightFixtureRow(id, entry), "light fixture");
}
