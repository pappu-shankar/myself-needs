import { getDb } from "@/modules/core/db/client";
import { institutions } from "../../schema/domain/institutions";

export function listAllInstitutions() {
  return getDb().select().from(institutions).all();
}
