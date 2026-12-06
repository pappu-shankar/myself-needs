"use client";

import {
  archiveInsurancePolicyAction,
  deleteInsurancePolicyAction,
  unarchiveInsurancePolicyAction,
} from "@/modules/finance/actions/domain/insurance";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { RecordActions } from "@/components/patterns/record-actions";
import { InsuranceForm, type InsurancePolicyFormData } from "./insurance-form";

type RecurringRuleOption = { id: number; note: string | null };

export function AddInsurance({ recurringRules }: { recurringRules: RecurringRuleOption[] }) {
  return (
    <AddRecordDialog
      label="Add insurance policy"
      title="Add insurance policy"
      description="Life, health, term, and vehicle insurance policies."
    >
      {(close) => <InsuranceForm recurringRules={recurringRules} onSuccess={close} />}
    </AddRecordDialog>
  );
}

export function InsuranceActions({
  policy,
  recurringRules,
}: {
  policy: InsurancePolicyFormData & { archivedAt: string | null };
  recurringRules: RecurringRuleOption[];
}) {
  const label = `${policy.provider} — ${policy.name}`;
  return (
    <RecordActions
      id={policy.id}
      name={label}
      noun="policy"
      archived={Boolean(policy.archivedAt)}
      editForm={(close) => (
        <InsuranceForm policy={policy} recurringRules={recurringRules} onSuccess={close} />
      )}
      archiveAction={archiveInsurancePolicyAction}
      unarchiveAction={unarchiveInsurancePolicyAction}
      deleteAction={deleteInsurancePolicyAction}
      archiveHint={`Archive "${label}"? It will be hidden from listings but premium history stays intact.`}
    />
  );
}
