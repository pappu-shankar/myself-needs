"use client";

import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { MedicationForm } from "./medication-form";

export function AddMedication() {
  return (
    <AddRecordDialog
      label="Add medication"
      title="Add medication"
      description="Track a medication and log doses against it."
    >
      {(close) => <MedicationForm onSuccess={close} />}
    </AddRecordDialog>
  );
}
