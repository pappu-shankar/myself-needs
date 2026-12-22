import { insertFixture, updateFixtureRow, type NewFixture } from "../db/queries/fixtures";
import { requireUpdated } from "./guards";

export function createFixture(entry: NewFixture) {
  return insertFixture(entry);
}

export function updateFixture(id: number, entry: Partial<NewFixture>) {
  return requireUpdated(updateFixtureRow(id, entry), "fixture");
}
