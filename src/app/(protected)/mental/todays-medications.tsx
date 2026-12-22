"use client";

import { logDoseInstantAction } from "@/modules/mental/actions/medications";
import type { TodaysMedication } from "@/modules/mental/contracts";
import { TodaysMedicationsList } from "@/components/patterns/todays-medications-list";

export function TodaysMedications({
  medications,
  today,
}: {
  medications: TodaysMedication[];
  today: string;
}) {
  return (
    <TodaysMedicationsList
      medications={medications}
      onLogDose={(medicationId) => logDoseInstantAction({ medicationId, date: today })}
    />
  );
}
