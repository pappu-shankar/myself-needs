"use client";

import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { GoalForm, type GoalCurrencies } from "./goal-form";

export function AddGoal(currencies: GoalCurrencies) {
  return (
    <AddRecordDialog
      label="Add goal"
      title="Add goal"
      description="A financial or non-financial goal, sorted by priority."
    >
      {(close) => <GoalForm {...currencies} onSuccess={close} />}
    </AddRecordDialog>
  );
}
