"use client";

import { logDoseInstantAction } from "@/modules/health/actions/medications";
import { useOptimisticAction } from "@/lib/use-optimistic-action";
import type { getTodaysMedications } from "@/modules/health";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

type TodaysMedication = ReturnType<typeof getTodaysMedications>[number];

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
    <li className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-0">
      <div>
        <p className="font-medium">{medication.name}</p>
        <p className="text-sm text-muted-foreground">
          {[medication.dosage, medication.frequency].filter(Boolean).join(" · ") || "—"}
          <span role="status" className="ml-2">
            {dosesLogged > 0 && `· ${dosesLogged} dose${dosesLogged === 1 ? "" : "s"} logged today`}
          </span>
        </p>
      </div>
      <Button type="button" variant="outline" disabled={pending} onClick={() => perform(null)}>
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
        description="Add one below to start tracking doses."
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
