"use client";

import {
  archiveGoalAction,
  deleteGoalAction,
  unarchiveGoalAction,
} from "@/modules/finance/actions/domain/goals";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { RecordActions } from "@/components/patterns/record-actions";
import { GoalForm, type GoalFormData } from "./goal-form";

export function AddGoal() {
  return (
    <AddRecordDialog
      label="Add goal"
      title="Add goal"
      description="Set a financial target with a deadline and priority."
    >
      {(close) => <GoalForm onSuccess={close} />}
    </AddRecordDialog>
  );
}

/**
 * A goal that is done with is archived (with Undo), like an account or a
 * holding. Delete is refused while holdings or recurring rules are linked.
 */
export function GoalActions({ goal }: { goal: GoalFormData & { archivedAt: string | null } }) {
  return (
    <RecordActions
      id={goal.id}
      name={goal.name}
      noun="goal"
      archived={Boolean(goal.archivedAt)}
      editForm={(close) => <GoalForm goal={goal} onSuccess={close} />}
      archiveAction={archiveGoalAction}
      unarchiveAction={unarchiveGoalAction}
      deleteAction={deleteGoalAction}
    />
  );
}
