import {
  insertProject,
  listProjects,
  updateProjectRow,
  type NewProject,
} from "../db/queries/projects";
import { requireUpdated } from "./guards";

export function getProjects() {
  return listProjects();
}

export function createProject(entry: NewProject) {
  return insertProject(entry);
}

export function updateProject(id: number, entry: Partial<NewProject>) {
  return requireUpdated(updateProjectRow(id, entry), "project");
}
