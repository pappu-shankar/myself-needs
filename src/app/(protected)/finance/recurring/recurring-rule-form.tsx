"use client";

import { useState } from "react";
import { todayIso } from "@/lib/dates";
import {
  addRecurringRuleAction,
  editRecurringRuleAction,
} from "@/modules/finance/actions/domain/recurring";
import type { ActionState } from "@/modules/core/action/types";
import {
  TRANSACTION_TYPES,
  RECURRING_FREQUENCIES,
  type TransactionType,
} from "@/modules/finance/contracts";
import { useActionSuccess } from "@/lib/use-action-success";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { toMajor } from "@/lib/format";
import { useSafeActionState } from "@/lib/use-safe-action-state";

export interface RecurringRuleFormData {
  id: number;
  type: TransactionType;
  accountId: number;
  toAccountId: number | null;
  categoryId: number | null;
  amountMinor: number;
  currency: string;
  frequency: string;
  startDate: string;
  endDate: string | null;
  note: string | null;
  linkedGoalId: number | null;
}

interface RecurringRuleFormProps {
  accounts: { id: number; name: string }[];
  categories: { id: number; name: string; type: string }[];
  goals: { id: number; name: string }[];
  onSuccess?: () => void;
  rule?: RecurringRuleFormData;
}

export function RecurringRuleForm({
  accounts,
  categories,
  goals,
  onSuccess,
  rule,
}: RecurringRuleFormProps) {
  const isEdit = !!rule;
  const action = isEdit ? editRecurringRuleAction : addRecurringRuleAction;
  const initialState: ActionState = {};
  const [state, formAction, isPending] = useSafeActionState(action, initialState);
  const [type, setType] = useState<TransactionType>(rule?.type ?? "expense");

  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {isEdit && <input type="hidden" name="id" value={rule.id} />}

      <FormField label="Type" htmlFor="recurringType">
        <NativeSelect
          id="recurringType"
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value as TransactionType)}
        >
          {TRANSACTION_TYPES.map((t) => (
            <option key={t} value={t}>
              {t[0].toUpperCase() + t.slice(1)}
            </option>
          ))}
        </NativeSelect>
      </FormField>

      <FormField
        label={type === "transfer" ? "From account" : "Account"}
        htmlFor="recurringAccountId"
        required
      >
        <NativeSelect
          id="recurringAccountId"
          name="accountId"
          required
          defaultValue={rule?.accountId}
        >
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>

      {type === "transfer" ? (
        <FormField label="To account" htmlFor="recurringToAccountId" required>
          <NativeSelect
            id="recurringToAccountId"
            name="toAccountId"
            required
            defaultValue={rule?.toAccountId ?? undefined}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      ) : (
        <FormField label="Category" htmlFor="recurringCategoryId" required>
          <NativeSelect
            id="recurringCategoryId"
            name="categoryId"
            required
            defaultValue={rule?.categoryId ?? undefined}
          >
            {categories
              .filter((c) => c.type === type)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </NativeSelect>
        </FormField>
      )}

      <FormField label="Amount" htmlFor="recurringAmount" required>
        <Input
          type="number"
          step="any"
          name="amount"
          id="recurringAmount"
          required
          defaultValue={rule ? toMajor(rule.amountMinor, rule.currency) : undefined}
          className="tabular-nums"
        />
      </FormField>

      <FormField label="Frequency" htmlFor="frequency">
        <NativeSelect id="frequency" name="frequency" defaultValue={rule?.frequency}>
          {RECURRING_FREQUENCIES.map((f) => (
            <option key={f} value={f}>
              {f[0].toUpperCase() + f.slice(1).replace("_", "-")}
            </option>
          ))}
        </NativeSelect>
      </FormField>

      <FormField label="Start date" htmlFor="startDate" required>
        <Input
          type="date"
          name="startDate"
          id="startDate"
          required
          defaultValue={rule?.startDate ?? todayIso()}
        />
      </FormField>
      <FormField label="End date" htmlFor="endDate" hint="Optional">
        <Input type="date" name="endDate" id="endDate" defaultValue={rule?.endDate ?? undefined} />
      </FormField>
      <FormField label="Note" htmlFor="recurringNote">
        <Input type="text" name="note" id="recurringNote" defaultValue={rule?.note ?? undefined} />
      </FormField>

      {goals.length > 0 && (
        <FormField label="Linked goal" htmlFor="recurringLinkedGoalId">
          <NativeSelect
            id="recurringLinkedGoalId"
            name="linkedGoalId"
            defaultValue={rule?.linkedGoalId ?? undefined}
          >
            <option value="">Not linked</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      )}

      <FormNotice error={state.error} className="sm:col-span-2" />
      <Button
        type="submit"
        loading={isPending}
        className="self-end sm:col-span-2 sm:justify-self-end"
      >
        {isEdit ? "Save" : "Add recurring rule"}
      </Button>
    </form>
  );
}
