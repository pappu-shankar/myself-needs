"use client";

import { useState } from "react";
import { MoreHorizontalIcon, PencilIcon, ArchiveIcon } from "lucide-react";
import { retireGoalAction } from "@/modules/finance/actions/domain/goals";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EditGoalDialog } from "./add-goal-dialog";
import type { GoalFormData } from "./goal-form";

interface GoalRowActionsProps {
  goal: GoalFormData;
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

export function GoalRowActions({ goal }: GoalRowActionsProps) {
  const [confirmRetire, setConfirmRetire] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon className="size-4" />
          <span className="sr-only">Actions</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <EditGoalDialog goal={goal}>
            <DropdownMenuItem>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
          </EditGoalDialog>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmRetire(true)}>
            <ArchiveIcon className="size-4" />
            Retire
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmRetire}
        onOpenChange={setConfirmRetire}
        title="Retire goal"
        description={`Retire "${goal.name}"? If holdings or recurring rules are linked, it will be archived rather than deleted.`}
        confirmLabel="Retire"
        onConfirm={() => submitAction(retireGoalAction, { id: String(goal.id) })}
      />
    </>
  );
}
