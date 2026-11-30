import { and, eq, or, isNull, gte, lte, desc, inArray, sql } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { medications } from "../schema/medications";
import { medicationLogs } from "../schema/medication-logs";

export type NewMedication = typeof medications.$inferInsert;
export type NewMedicationLog = typeof medicationLogs.$inferInsert;

/** Active as of `today`: started on/before today, and either no end date or ends on/after today. */
export function listActiveMedications(today: string) {
  return getDb()
    .select()
    .from(medications)
    .where(
      and(
        lte(medications.startDate, today),
        or(isNull(medications.endDate), gte(medications.endDate, today)),
      ),
    )
    .orderBy(medications.name)
    .all();
}

export function listAllMedications() {
  return getDb().select().from(medications).orderBy(medications.name).all();
}

export function getMedicationByIdRow(id: number) {
  return getDb().select().from(medications).where(eq(medications.id, id)).get();
}

export function insertMedication(entry: NewMedication) {
  return getDb().insert(medications).values(entry).returning().get();
}

export function insertMedicationLog(entry: NewMedicationLog) {
  return getDb().insert(medicationLogs).values(entry).returning().get();
}

/** Doses logged on `date` per medication — a simple adherence signal, not matched against a parsed frequency. */
export function countLogsByMedicationOnDate(
  medicationIds: readonly number[],
  date: string,
): Map<number, number> {
  if (medicationIds.length === 0) return new Map();
  const rows = getDb()
    .select({ medicationId: medicationLogs.medicationId, value: sql<number>`COUNT(*)` })
    .from(medicationLogs)
    .where(
      and(inArray(medicationLogs.medicationId, [...medicationIds]), eq(medicationLogs.date, date)),
    )
    .groupBy(medicationLogs.medicationId)
    .all();
  return new Map(rows.map((row) => [row.medicationId, row.value]));
}

export function listRecentLogsForMedication(medicationId: number, limit = 14) {
  return getDb()
    .select()
    .from(medicationLogs)
    .where(eq(medicationLogs.medicationId, medicationId))
    .orderBy(desc(medicationLogs.date), desc(medicationLogs.id))
    .limit(limit)
    .all();
}
