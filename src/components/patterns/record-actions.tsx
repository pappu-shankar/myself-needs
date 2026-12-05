"use client";

import * as React from "react";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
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
import type { ActionState } from "@/modules/core/action/types";

type RecordAction = (previous: ActionState<void>, formData: FormData) => Promise<ActionState<void>>;

/** Calls a form action for one record id; a refusal is thrown for the dialog to show. */
export async function runRecordAction(action: RecordAction, id: number | string): Promise<void> {
  const formData = new FormData();
  formData.set("id", String(id));
  const result = await action({}, formData);
  if (result.error) throw new Error(result.error);
}

/**
 * Edit, archive or restore, and delete for one row. The dialogs live outside
 * the menu, so closing the menu never closes them and nothing interactive is
 * nested inside a menu item.
 */
export function RecordActions({
  id,
  name,
  noun,
  archived,
  editForm,
  archiveAction,
  unarchiveAction,
  deleteAction,
  archiveHint,
}: {
  id: number;
  name: string;
  /** Lower case, e.g. "category". */
  noun: string;
  archived: boolean;
  editForm?: (close: () => void) => React.ReactNode;
  archiveAction: RecordAction;
  unarchiveAction: RecordAction;
  deleteAction: RecordAction;
  archiveHint: string;
}) {
  const [open, setOpen] = React.useState<"edit" | "archive" | "delete" | null>(null);
  const close = () => setOpen(null);
  const verb = archived ? "Unarchive" : "Archive";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon />
          <span className="sr-only">Actions for {name}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {editForm && (
            <DropdownMenuItem onClick={() => setOpen("edit")}>
              <PencilIcon />
              Edit
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => setOpen("archive")}>
            {archived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
            {verb}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setOpen("delete")}>
            <Trash2Icon />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {editForm && (
        <Dialog open={open === "edit"} onOpenChange={(next) => setOpen(next ? "edit" : null)}>
          <DialogContent size="md">
            <DialogHeader>
              <DialogTitle>Edit {noun}</DialogTitle>
            </DialogHeader>
            {editForm(close)}
          </DialogContent>
        </Dialog>
      )}
      <ConfirmDialog
        open={open === "archive"}
        onOpenChange={(next) => setOpen(next ? "archive" : null)}
        title={`${verb} ${noun}`}
        description={archived ? `Restore "${name}" to the active list?` : archiveHint}
        confirmLabel={verb}
        variant="default"
        onConfirm={() => runRecordAction(archived ? unarchiveAction : archiveAction, id)}
      />
      <ConfirmDialog
        open={open === "delete"}
        onOpenChange={(next) => setOpen(next ? "delete" : null)}
        title={`Delete ${noun}`}
        description={`Permanently delete "${name}"? This cannot be undone, and is only possible while nothing refers to it. Otherwise, archive it.`}
        confirmLabel="Delete"
        onConfirm={() => runRecordAction(deleteAction, id)}
      />
    </>
  );
}
