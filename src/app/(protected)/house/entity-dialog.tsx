"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";

/**
 * The one dialog every house record uses.
 *
 * - Adding (`editing` false): the shared `AddRecordDialog`.
 * - Editing from a row: an outline "Edit" button and a dialog.
 * - Editing from a click in the 3D view or on the plan: pass `open` and
 *   `onOpenChange` and leave `triggerLabel` out, so there is no button.
 *
 * Dialogs are bottom sheets on phones (see `DialogContent`). House records
 * are never archived or deleted, so `RecordActions` does not apply.
 */
export function EntityDialog({
  noun,
  description,
  editing,
  triggerLabel,
  open: openProp,
  onOpenChange,
  children,
}: {
  /** Lower case, e.g. "floor". */
  noun: string;
  description: string;
  editing: boolean;
  triggerLabel?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: (close: () => void) => ReactNode;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  if (!editing && triggerLabel && openProp === undefined) {
    return (
      <AddRecordDialog label={triggerLabel} title={`Add ${noun}`} description={description}>
        {children}
      </AddRecordDialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {triggerLabel && (
        <DialogTrigger render={<Button variant="outline" size="sm" />}>
          {triggerLabel}
        </DialogTrigger>
      )}
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{`${editing ? "Edit" : "Add"} ${noun}`}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}
