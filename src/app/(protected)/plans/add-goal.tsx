"use client";

import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { GoalForm } from "./goal-form";

export function AddGoal() {
  return (
    <AddRecordDialog
      label="Add goal"
      title="Add goal"
      description="A financial or non-financial goal, sorted by priority."
    >
      {(close) => <GoalForm onSuccess={close} />}
    </AddRecordDialog>
  );
}
