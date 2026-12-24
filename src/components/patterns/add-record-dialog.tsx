"use client";

import * as React from "react";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useQuickAddFor, type QuickAddKind } from "./quick-add-coverage";

/** The "Add …" button and its dialog. The form calls `close` once it has saved. */
export function AddRecordDialog({
  label,
  title,
  description,
  quickAddKind,
  children,
}: {
  label: string;
  title: string;
  description?: string;
  /** Set when Quick add creates this record too; the button then leaves phones to it. */
  quickAddKind?: QuickAddKind;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const inQuickAdd = useQuickAddFor(quickAddKind) !== null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className={inQuickAdd ? "max-md:hidden" : undefined} />}>
        <PlusIcon />
        {label}
      </DialogTrigger>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}
