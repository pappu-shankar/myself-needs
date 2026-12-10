"use client";

import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { SchemeTemplateForm } from "./scheme-template-form";

export function AddSchemeTemplate() {
  return (
    <AddRecordDialog
      label="Add scheme template"
      title="Add scheme template"
      description="Government scheme reference rates and lock-in periods."
    >
      {(close) => <SchemeTemplateForm onSuccess={close} />}
    </AddRecordDialog>
  );
}
