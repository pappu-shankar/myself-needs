"use client";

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
import { useNotify } from "@/components/shell/notices";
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
      />
    </div>
  );
}

/**
 * Pausing stops future due periods on a rule that is still current; it has its
 * own button because it is not archiving. Both directions are reversible, so
 * neither asks first: pausing offers Undo.
 */
function PauseResume({ id, name, paused }: { id: number; name: string; paused: boolean }) {
  const notify = useNotify();
  const verb = paused ? "Resume" : "Pause";

  async function undoPause() {
    try {
      await runRecordAction(resumeRecurringRuleAction, id);
    } catch (error) {
      notify({
        message: `Couldn't undo: ${error instanceof Error ? error.message : "something went wrong."}`,
        tone: "error",
      });
    }
  }

  async function toggle() {
    try {
      await runRecordAction(paused ? resumeRecurringRuleAction : pauseRecurringRuleAction, id);
    } catch (error) {
      notify({
        message: `Couldn't ${verb.toLowerCase()} ${name}: ${
          error instanceof Error ? error.message : "something went wrong."
        }`,
        tone: "error",
      });
      return;
    }
    if (paused) notify({ message: `Resumed ${name}`, tone: "success" });
    else notify({ message: `Paused ${name}`, undo: undoPause });
  }

  return (
    <Button variant="ghost" size="icon-sm" onClick={toggle}>
      {paused ? <PlayIcon /> : <PauseIcon />}
      <span className="sr-only">
        {verb} {name}
      </span>
    </Button>
  );
}
