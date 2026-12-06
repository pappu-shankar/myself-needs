/** Reported by a click on a wall/opening/furniture/light-fixture mesh or a plan item — see `HouseWorkspace`, which opens that entity's own edit dialog. */
export type HouseSelection = {
  kind: "room" | "opening" | "furniture" | "lightFixture";
  id: number;
};
