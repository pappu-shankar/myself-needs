"use client";

import { useState } from "react";
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { deleteHoldingAction } from "@/modules/finance/actions/domain/investments";
import type { getHoldingsWithValue } from "@/modules/finance";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EditHoldingDialog } from "./add-holding-dialog";

type Holding = ReturnType<typeof getHoldingsWithValue>[number];

interface HoldingRowActionsProps {
  holding: Holding;
  accounts: { id: number; name: string }[];
  schemeTemplates: { id: number; name: string }[];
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

export function HoldingRowActions({
  holding,
  accounts,
  schemeTemplates,
  goals,
}: HoldingRowActionsProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon className="size-4" />
          <span className="sr-only">Actions</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <EditHoldingDialog
            holding={{
              id: holding.id,
              type: holding.type,
              name: holding.name,
              accountId: holding.accountId,
              interestRate: holding.rateBps === null ? undefined : holding.rateBps / 100,
              maturityDate: holding.maturityDate,
              schemeTemplateId: holding.schemeTemplateId,
              isin: holding.isin,
              externalCode: holding.externalCode,
              notes: holding.notes,
              is80cEligible: holding.is80cEligible,
              linkedGoalId: holding.linkedGoalId,
            }}
            accounts={accounts}
            schemeTemplates={schemeTemplates}
            goals={goals}
          >
            <DropdownMenuItem>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
          </EditHoldingDialog>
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
        title="Delete holding"
        description={`Permanently delete "${holding.name}" and all its cash flows and valuations? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() => submitAction(deleteHoldingAction, { id: String(holding.id) })}
      />
    </>
  );
}
