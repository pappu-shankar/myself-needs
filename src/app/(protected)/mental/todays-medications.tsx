"use client";

import { logDoseInstantAction } from "@/modules/mental/actions/medications";
import { useOptimisticAction } from "@/lib/use-optimistic-action";
import type { TodaysMedication } from "@/modules/mental/contracts";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

function MedicationRow({ medication, today }: { medication: TodaysMedication; today: string }) {
  const {
    state: dosesLogged,
    pending,
    perform,
  } = useOptimisticAction(
    medication.dosesLoggedToday,
    (count, _input: null) => count + 1,
    () => logDoseInstantAction({ medicationId: medication.id, date: today }),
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
