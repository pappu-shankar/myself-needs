"use client";

import { useActionState } from "react";
import { logDoseAction, type LogDoseState } from "@/modules/mental/actions/medications";
import type { TodaysMedication } from "@/modules/mental/contracts";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

const initialState: LogDoseState = {};

function MedicationRow({ medication, today }: { medication: TodaysMedication; today: string }) {
  const [state, formAction, isPending] = useActionState(logDoseAction, initialState);

  return (
    <li className="flex flex-col gap-3 border-b border-border py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <p className="font-medium">{medication.name}</p>
        <p className="text-sm text-muted-foreground">
          {[medication.dosage, medication.frequency].filter(Boolean).join(" · ") || "—"}
          {medication.dosesLoggedToday > 0 && (
            <span className="ml-2">
              · {medication.dosesLoggedToday} dose{medication.dosesLoggedToday === 1 ? "" : "s"}{" "}
              logged today
            </span>
          )}
        </p>
      </div>
      <form action={formAction} className="[&>button]:w-full sm:[&>button]:w-auto">
        <input type="hidden" name="medicationId" value={medication.id} />
        <input type="hidden" name="date" value={today} />
        <Button type="submit" variant="outline" loading={isPending}>
          Log dose
        </Button>
      </form>
      {state.error && (
        <p role="alert" className="text-xs text-destructive">
          {state.error}
        </p>
      )}
    </li>
  );
}

export function TodaysMedications({
  medications,
  today,
}: {
  medications: TodaysMedication[];
  today: string;
}) {
  if (medications.length === 0) {
    return (
      <EmptyState
        title="No active medications"
        description="Every medication has ended or not started yet. Add one to start tracking doses."
      />
    );
  }

  return (
    <ul>
      {medications.map((m) => (
        <MedicationRow key={m.id} medication={m} today={today} />
      ))}
    </ul>
  );
}
