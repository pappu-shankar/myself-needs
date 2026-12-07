"use client";

import {
  archiveCategoryAction,
  deleteCategoryAction,
  unarchiveCategoryAction,
} from "@/modules/finance/actions/domain/categories";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { RecordActions } from "@/components/patterns/record-actions";
import { CategoryForm, type CategoryFormData } from "./category-form";

export function AddCategory() {
  return (
    <AddRecordDialog
      label="Add category"
      title="Add category"
      description="Income and expense categories used to classify transactions."
    >
      {(close) => <CategoryForm onSuccess={close} />}
    </AddRecordDialog>
  );
}

export function CategoryActions({
  category,
}: {
  category: CategoryFormData & { archivedAt: string | null };
}) {
  return (
    <RecordActions
      id={category.id}
      name={category.name}
      noun="category"
      archived={Boolean(category.archivedAt)}
      editForm={(close) => <CategoryForm category={category} onSuccess={close} />}
      archiveAction={archiveCategoryAction}
      unarchiveAction={unarchiveCategoryAction}
      deleteAction={deleteCategoryAction}
      archiveHint={`Archive "${category.name}"? It will be hidden from pickers but transactions filed under it stay intact.`}
    />
  );
}
