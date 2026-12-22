"use client";

import { useState } from "react";
import { ArchiveIcon, MoreHorizontalIcon, PencilIcon } from "lucide-react";
import { retireGoalAction } from "@/modules/finance/actions/domain/goals";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { runRecordAction } from "@/components/patterns/record-actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
 * A goal is retired, not deleted or archived by hand: the service deletes it
 * when nothing refers to it and archives it otherwise, so there is one action.
 * (`RecordActions` assumes separate archive and delete, which does not fit.)
 */
export function GoalActions({ goal }: { goal: GoalFormData }) {
  const [open, setOpen] = useState<"edit" | "retire" | null>(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon />
          <span className="sr-only">Actions for {goal.name}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setOpen("edit")}>
            <PencilIcon />
            Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setOpen("retire")}>
            <ArchiveIcon />
            Retire
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open === "edit"} onOpenChange={(next) => setOpen(next ? "edit" : null)}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Edit goal</DialogTitle>
          </DialogHeader>
          <GoalForm goal={goal} onSuccess={() => setOpen(null)} />
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={open === "retire"}
        onOpenChange={(next) => setOpen(next ? "retire" : null)}
        title="Retire goal"
        description={`Retire "${goal.name}"? If holdings or recurring rules are linked, it will be archived rather than deleted.`}
        confirmLabel="Retire"
        onConfirm={() => runRecordAction(retireGoalAction, goal.id)}
      />
    </>
  );
}
