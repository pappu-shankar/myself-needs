import { getDb } from "@/modules/core/db/client";
import { physiques } from "../schema/physiques";

export type NewPhysique = typeof physiques.$inferInsert;

export function insertPhysique(entry: NewPhysique) {
  return getDb().insert(physiques).values(entry).returning().get();
}
