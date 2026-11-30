"use client";

import { useState } from "react";
import {
  MoreHorizontalIcon,
  PencilIcon,
  ArchiveIcon,
  ArchiveRestoreIcon,
  Trash2Icon,
} from "lucide-react";
import {
  archiveAccountAction,
  unarchiveAccountAction,
  deleteAccountAction,
} from "@/modules/finance/actions/domain/accounts";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EditAccountDialog } from "./add-account-dialog";
import type { AccountFormData } from "./account-form";

interface AccountRowActionsProps {
  account: AccountFormData & { archivedAt: string | null };
}

async function submitAction(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  action: (prev: any, fd: FormData) => Promise<any>,
  data: Record<string, string>,
) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.append(k, v);
  const result = await action({}, fd);
  if (result && typeof result === "object" && "error" in result && result.error) {
    throw new Error(result.error as string);
  }
}

export function AccountRowActions({ account }: AccountRowActionsProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const isArchived = !!account.archivedAt;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon className="size-4" />
          <span className="sr-only">Actions</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <EditAccountDialog account={account}>
            <DropdownMenuItem>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
          </EditAccountDialog>
          <DropdownMenuItem onClick={() => setConfirmArchive(true)}>
            {isArchived ? (
              <>
                <ArchiveRestoreIcon className="size-4" /> Unarchive
              </>
            ) : (
              <>
                <ArchiveIcon className="size-4" /> Archive
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmDelete(true)}>
            <Trash2Icon className="size-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete account"
        description={`Permanently delete "${account.name}"? This cannot be undone, and is only possible while nothing refers to it. Otherwise, archive it.`}
        confirmLabel="Delete"
        onConfirm={() => submitAction(deleteAccountAction, { id: String(account.id) })}
      />

      <ConfirmDialog
        open={confirmArchive}
        onOpenChange={setConfirmArchive}
        title={isArchived ? "Unarchive account" : "Archive account"}
        description={
          isArchived
            ? `Restore "${account.name}" to the active list?`
            : `Archive "${account.name}"? It will be hidden from pickers but its balance stays in your net worth.`
        }
        confirmLabel={isArchived ? "Unarchive" : "Archive"}
        variant="default"
        onConfirm={() =>
          submitAction(isArchived ? unarchiveAccountAction : archiveAccountAction, {
            id: String(account.id),
          })
        }
      />
    </>
  );
}
