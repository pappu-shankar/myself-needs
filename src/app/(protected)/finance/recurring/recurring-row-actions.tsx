"use client";

import { useState } from "react";
import {
  MoreHorizontalIcon,
  PencilIcon,
  PauseIcon,
  PlayIcon,
  ArchiveIcon,
  ArchiveRestoreIcon,
  Trash2Icon,
} from "lucide-react";
import {
  pauseRecurringRuleAction,
  resumeRecurringRuleAction,
  archiveRecurringRuleAction,
  unarchiveRecurringRuleAction,
  deleteRecurringRuleAction,
} from "@/modules/finance/actions/domain/recurring";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EditRecurringRuleDialog } from "./add-recurring-rule-dialog";
import type { RecurringRuleFormData } from "./recurring-rule-form";

interface RecurringRowActionsProps {
  rule: RecurringRuleFormData & { pausedAt: string | null; archivedAt: string | null };
  accounts: { id: number; name: string }[];
  categories: { id: number; name: string; type: string }[];
  goals: { id: number; name: string }[];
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

export function RecurringRowActions({
  rule,
  accounts,
  categories,
  goals,
}: RecurringRowActionsProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const isPaused = !!rule.pausedAt;
  const isArchived = !!rule.archivedAt;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon className="size-4" />
          <span className="sr-only">Actions</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <EditRecurringRuleDialog
            rule={rule}
            accounts={accounts}
            categories={categories}
            goals={goals}
          >
            <DropdownMenuItem>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
          </EditRecurringRuleDialog>
          <DropdownMenuItem
            onClick={() =>
              submitAction(isPaused ? resumeRecurringRuleAction : pauseRecurringRuleAction, {
                id: String(rule.id),
              })
            }
          >
            {isPaused ? (
              <>
                <PlayIcon className="size-4" /> Resume
              </>
            ) : (
              <>
                <PauseIcon className="size-4" /> Pause
              </>
            )}
          </DropdownMenuItem>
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
        title="Delete recurring rule"
        description={`Permanently delete "${rule.note || "this rule"}"? This cannot be undone, and is only possible while nothing refers to it. Otherwise, archive it.`}
        confirmLabel="Delete"
        onConfirm={() => submitAction(deleteRecurringRuleAction, { id: String(rule.id) })}
      />

      <ConfirmDialog
        open={confirmArchive}
        onOpenChange={setConfirmArchive}
        title={isArchived ? "Unarchive recurring rule" : "Archive recurring rule"}
        description={
          isArchived
            ? `Restore "${rule.note || "this rule"}" to the active list?`
            : `Archive "${rule.note || "this rule"}"? It will stop producing due periods.`
        }
        confirmLabel={isArchived ? "Unarchive" : "Archive"}
        variant="default"
        onConfirm={() =>
          submitAction(isArchived ? unarchiveRecurringRuleAction : archiveRecurringRuleAction, {
            id: String(rule.id),
          })
        }
      />
    </>
  );
}
