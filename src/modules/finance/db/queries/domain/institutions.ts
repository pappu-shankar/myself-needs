import { eq } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { institutions } from "../../schema/domain/institutions";

export function listAllInstitutions() {
  return getDb().select().from(institutions).orderBy(institutions.name).all();
}

export function getInstitutionById(id: number) {
  return getDb().select().from(institutions).where(eq(institutions.id, id)).get();
}

export function insertInstitution(data: {
  name: string;
  kind: "bank" | "broker" | "amc" | "insurer" | "custodian" | "other";
  country?: string | null;
  notes?: string | null;
}) {
  return getDb().insert(institutions).values(data).returning().get();
}

export function updateInstitution(
  id: number,
  data: {
    name?: string;
    kind?: "bank" | "broker" | "amc" | "insurer" | "custodian" | "other";
    country?: string | null;
    notes?: string | null;
  },
) {
  return getDb().update(institutions).set(data).where(eq(institutions.id, id)).returning().get();
}

export function deleteInstitutionRow(id: number) {
  return getDb().delete(institutions).where(eq(institutions.id, id)).returning().get();
}
