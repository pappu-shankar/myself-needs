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
import { useNotify } from "@/components/shell/notices";
import type { ActionState } from "@/modules/core/action/types";
import { callAction } from "@/lib/call-action";

type RecordAction = (previous: ActionState<void>, formData: FormData) => Promise<ActionState<void>>;

/** Calls a form action for one record id; a refusal (or a lost connection) is
 * thrown as a message for the dialog or notice to show. */
export async function runRecordAction(action: RecordAction, id: number | string): Promise<void> {
  const formData = new FormData();
  formData.set("id", String(id));
  const result = await callAction(() => action({}, formData));
  if (result.error) throw new Error(result.error);
}

/**
 * Edit, archive or restore, and delete for one row. The dialogs live outside
 * the menu, so closing the menu never closes them and nothing interactive is
 * nested inside a menu item.
 *
 * Archiving and restoring need no confirmation because they are reversible:
 * archiving shows an "Archived <name>" notice with Undo. Delete keeps its
 * confirmation. Leave out `archiveAction`/`unarchiveAction` for a record that
 * can only be deleted, or `deleteAction` for one that can only be archived.
 */
export function RecordActions({
  id,
  name,
  noun,
  archived = false,
  editForm,
  archiveAction,
  unarchiveAction,
  deleteAction,
}: {
  id: number;
  name: string;
  /** Lower case, e.g. "category". */
  noun: string;
  archived?: boolean;
  editForm?: (close: () => void) => React.ReactNode;
  archiveAction?: RecordAction;
  unarchiveAction?: RecordAction;
  deleteAction?: RecordAction;
}) {
  const [open, setOpen] = React.useState<"edit" | "delete" | null>(null);
  const notify = useNotify();
  const close = () => setOpen(null);

  const canToggle = archived ? Boolean(unarchiveAction) : Boolean(archiveAction);
  const toggle = archived ? unarchiveAction : archiveAction;

  async function undoArchive() {
    try {
      await runRecordAction(unarchiveAction!, id);
    } catch (error) {
      notify({
        message: `Couldn't undo: ${error instanceof Error ? error.message : "something went wrong."}`,
        tone: "error",
      });
    }
  }

  async function toggleArchive() {
    if (!toggle) return;
    try {
      await runRecordAction(toggle, id);
    } catch (error) {
      notify({
        message: `Couldn't ${archived ? "unarchive" : "archive"} ${name}: ${
          error instanceof Error ? error.message : "something went wrong."
        }`,
        tone: "error",
      });
      return;
    }
    if (archived) notify({ message: `Unarchived ${name}`, tone: "success" });
    else notify({ message: `Archived ${name}`, undo: unarchiveAction ? undoArchive : undefined });
  }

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
          {canToggle && (
            <DropdownMenuItem onClick={toggleArchive}>
              {archived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
              {archived ? "Unarchive" : "Archive"}
            </DropdownMenuItem>
          )}
          {deleteAction && (editForm || canToggle) && <DropdownMenuSeparator />}
          {deleteAction && (
            <DropdownMenuItem variant="destructive" onClick={() => setOpen("delete")}>
              <Trash2Icon />
              Delete
            </DropdownMenuItem>
          )}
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
      {deleteAction && (
        <ConfirmDialog
          open={open === "delete"}
          onOpenChange={(next) => setOpen(next ? "delete" : null)}
          title={`Delete ${noun}`}
          description={`Permanently delete "${name}"? This cannot be undone${
            archiveAction
              ? ", and is only possible while nothing refers to it. Otherwise, archive it"
              : ""
          }.`}
          confirmLabel="Delete"
          onConfirm={() => runRecordAction(deleteAction, id)}
        />
      )}
    </>
  );
}
