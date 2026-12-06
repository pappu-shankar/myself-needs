"use client";

import { useState } from "react";
import { PauseIcon, PlayIcon } from "lucide-react";
import {
  archiveRecurringRuleAction,
  deleteRecurringRuleAction,
  pauseRecurringRuleAction,
  resumeRecurringRuleAction,
  unarchiveRecurringRuleAction,
} from "@/modules/finance/actions/domain/recurring";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { RecordActions, runRecordAction } from "@/components/patterns/record-actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RecurringRuleForm, type RecurringRuleFormData } from "./recurring-rule-form";

interface Options {
  accounts: { id: number; name: string }[];
  categories: { id: number; name: string; type: string }[];
  goals: { id: number; name: string }[];
}

export function AddRecurringRule(options: Options) {
  return (
    <AddRecordDialog
      label="Add recurring rule"
      title="Add recurring rule"
      description="Recurring rules — rent, subscriptions, EMIs — and their unconfirmed occurrences."
    >
      {(close) => <RecurringRuleForm {...options} onSuccess={close} />}
    </AddRecordDialog>
  );
}

export function RecurringActions({
  rule,
  ...options
}: Options & {
  rule: RecurringRuleFormData & { pausedAt: string | null; archivedAt: string | null };
}) {
  const label = rule.note || "this rule";
  return (
    <div className="flex items-center justify-end gap-1">
      <PauseResume id={rule.id} name={label} paused={Boolean(rule.pausedAt)} />
      <RecordActions
        id={rule.id}
        name={rule.note ?? `rule ${rule.id}`}
        noun="recurring rule"
        archived={Boolean(rule.archivedAt)}
        editForm={(close) => <RecurringRuleForm {...options} rule={rule} onSuccess={close} />}
        archiveAction={archiveRecurringRuleAction}
        unarchiveAction={unarchiveRecurringRuleAction}
        deleteAction={deleteRecurringRuleAction}
        archiveHint={`Archive "${label}"? It will stop producing due periods.`}
      />
    </div>
  );
}

/** Pausing stops future due periods on a rule that is still current; it has its own button because it is not archiving. */
function PauseResume({ id, name, paused }: { id: number; name: string; paused: boolean }) {
  const [open, setOpen] = useState(false);
  const verb = paused ? "Resume" : "Pause";
  return (
    <>
      <Button variant="ghost" size="icon-sm" onClick={() => setOpen(true)}>
        {paused ? <PlayIcon /> : <PauseIcon />}
        <span className="sr-only">
          {verb} {name}
        </span>
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`${verb} recurring rule`}
        description={
          paused
            ? `Resume "${name}"? It will produce due periods again.`
            : `Pause "${name}"? It stops producing due periods until resumed.`
        }
        confirmLabel={verb}
        variant="default"
        onConfirm={() =>
          runRecordAction(paused ? resumeRecurringRuleAction : pauseRecurringRuleAction, id)
        }
      />
    </>
  );
}
