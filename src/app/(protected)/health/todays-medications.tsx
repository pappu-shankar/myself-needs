"use client";

import { logDoseInstantAction } from "@/modules/health/actions/medications";
import type { getTodaysMedications } from "@/modules/health";
import { TodaysMedicationsList } from "@/components/patterns/todays-medications-list";

type TodaysMedication = ReturnType<typeof getTodaysMedications>[number];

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
