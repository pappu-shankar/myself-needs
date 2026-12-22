"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import { createProject, updateProject } from "../service/projects";
import { projectSchema, projectUpdateSchema } from "../validation/projects";

export const addProjectAction = defineFormAction(
  projectSchema,
  (input) => {
    createProject(input);
  },
  { idempotent: true },
);

export const updateProjectAction = defineFormAction(projectUpdateSchema, ({ id, ...entry }) => {
  updateProject(id, entry);
});
