"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import { createLightFixture, updateLightFixture } from "../service/light-fixtures";
import { lightFixtureSchema, lightFixtureUpdateSchema } from "../validation/light-fixtures";

export const addLightFixtureAction = defineFormAction(
  lightFixtureSchema,
  (input) => {
    createLightFixture(input);
  },
  { idempotent: true },
);

export const updateLightFixtureAction = defineFormAction(
  lightFixtureUpdateSchema,
  ({ id, ...entry }) => {
    updateLightFixture(id, entry);
  },
);
