"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import { createFixture, updateFixture } from "../service/fixtures";
import { fixtureSchema, fixtureUpdateSchema } from "../validation/fixtures";

export const addFixtureAction = defineFormAction(
  fixtureSchema,
  (input) => {
    createFixture(input);
  },
  { idempotent: true },
);

export const updateFixtureAction = defineFormAction(fixtureUpdateSchema, ({ id, ...entry }) => {
  updateFixture(id, entry);
});
