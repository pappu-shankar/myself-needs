"use client";

import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { BudgetForm } from "./budget-form";

export function AddBudget({ categories }: { categories: { id: number; name: string }[] }) {
  return (
    <AddRecordDialog
      label="Add budget"
      title="Add budget"
      description="Monthly spending limits by category."
    >
      {(close) =>
        categories.length === 0 ? (
          <p className="text-sm text-muted-foreground">Add an expense category first.</p>
        ) : (
          <BudgetForm categories={categories} onSuccess={close} />
        )
      }
    </AddRecordDialog>
  );
}
