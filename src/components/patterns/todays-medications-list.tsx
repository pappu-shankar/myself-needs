"use client";

import { useOptimisticAction } from "@/lib/use-optimistic-action";
import type { ActionState } from "@/modules/core/action/types";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

/** One medication on today's checklist. Health and mental each keep their own copy of this shape. */
export interface TodaysMedicationItem {
  id: number;
  name: string;
  dosage: string | null;
  frequency: string | null;
  dosesLoggedToday: number;
}

type LogDose = (medicationId: number) => Promise<ActionState<unknown>>;

function MedicationRow({
  medication,
  onLogDose,
}: {
  medication: TodaysMedicationItem;
  onLogDose: LogDose;
}) {
  const {
    state: dosesLogged,
    pending,
    perform,
  } = useOptimisticAction(
    medication.dosesLoggedToday,
    (count, _input: null) => count + 1,
    () => onLogDose(medication.id),
  );

  return (
    <li className="flex flex-col gap-3 border-b border-border py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <p className="font-medium">{medication.name}</p>
        <p className="text-sm text-muted-foreground">
          {[medication.dosage, medication.frequency].filter(Boolean).join(" · ") || "—"}
          <span role="status" className="ml-2">
            {dosesLogged > 0 && `· ${dosesLogged} dose${dosesLogged === 1 ? "" : "s"} logged today`}
          </span>
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() => perform(null)}
        className="w-full sm:w-auto"
      >
        Log dose
      </Button>
    </li>
  );
}

/**
 * Today's medication checklist: one row per active medication with a one-tap
 * "Log dose" that updates the count at once. Props only, so the health and
 * mental pages can share it without either module knowing about the other.
 */
export function TodaysMedicationsList({
  medications,
  onLogDose,
}: {
  medications: readonly TodaysMedicationItem[];
  onLogDose: LogDose;
}) {
  if (medications.length === 0) {
    return (
      <EmptyState title="No medications today" description="Add one to start tracking doses." />
    );
  }

  return (
    <ul>
      {medications.map((m) => (
        <MedicationRow key={m.id} medication={m} onLogDose={onLogDose} />
      ))}
    </ul>
  );
}
