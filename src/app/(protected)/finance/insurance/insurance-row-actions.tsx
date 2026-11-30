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
  archiveInsurancePolicyAction,
  unarchiveInsurancePolicyAction,
  deleteInsurancePolicyAction,
} from "@/modules/finance/actions/domain/insurance";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EditInsurancePolicyDialog } from "./add-insurance-dialog";
import type { InsurancePolicyFormData } from "./insurance-form";

interface InsuranceRowActionsProps {
  policy: InsurancePolicyFormData & { archivedAt: string | null };
  recurringRules: { id: number; note: string | null }[];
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

export function InsuranceRowActions({ policy, recurringRules }: InsuranceRowActionsProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const isArchived = !!policy.archivedAt;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon className="size-4" />
          <span className="sr-only">Actions</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <EditInsurancePolicyDialog policy={policy} recurringRules={recurringRules}>
            <DropdownMenuItem>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
          </EditInsurancePolicyDialog>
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
        title="Delete policy"
        description={`Permanently delete "${policy.provider} — ${policy.name}"? This cannot be undone, and is only possible while nothing refers to it. Otherwise, archive it.`}
        confirmLabel="Delete"
        onConfirm={() => submitAction(deleteInsurancePolicyAction, { id: String(policy.id) })}
      />

      <ConfirmDialog
        open={confirmArchive}
        onOpenChange={setConfirmArchive}
        title={isArchived ? "Unarchive policy" : "Archive policy"}
        description={
          isArchived
            ? `Restore "${policy.provider} — ${policy.name}" to the active list?`
            : `Archive "${policy.provider} — ${policy.name}"? It will be hidden from listings but premium history stays intact.`
        }
        confirmLabel={isArchived ? "Unarchive" : "Archive"}
        variant="default"
        onConfirm={() =>
          submitAction(isArchived ? unarchiveInsurancePolicyAction : archiveInsurancePolicyAction, {
            id: String(policy.id),
          })
        }
      />
    </>
  );
}
