"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  addAccountAction,
  editAccountAction,
  type AddAccountState,
} from "@/modules/finance/actions/domain/accounts";
import type { ActionState } from "@/modules/core/action/types";
import { ACCOUNT_TYPES, type AccountType } from "@/modules/finance/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";

const LABELS: Record<AccountType, string> = {
  checking: "Checking",
  savings: "Savings",
  cash: "Cash",
  credit_card: "Credit card",
  revolving_credit: "Revolving credit",
  loan: "Loan",
  investment: "Investment",
  receivable: "Receivable (money owed to you)",
};

const LIABILITY_TYPES = new Set<AccountType>(["credit_card", "revolving_credit", "loan"]);

export interface AccountFormData {
  id: number;
  name: string;
  type: AccountType;
  openingBalanceMinor: number;
  currency: string;
  excludeFromNetWorth: boolean;
}

interface AccountFormProps {
  onSuccess?: () => void;
  account?: AccountFormData;
}

export function AccountForm({ onSuccess, account }: AccountFormProps) {
  const isEdit = !!account;
  const action = isEdit ? editAccountAction : addAccountAction;
  const initialState: ActionState | AddAccountState = {};
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [type, setType] = useState<AccountType>(account?.type ?? "checking");
  const isLiability = LIABILITY_TYPES.has(type);

  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !isPending && !state.error) onSuccess?.();
    wasPending.current = isPending;
  }, [isPending, state.error, onSuccess]);

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-4">
      {isEdit && <input type="hidden" name="id" value={account.id} />}

      <FormField label="Name" htmlFor="name" required>
        <Input type="text" name="name" required defaultValue={account?.name} />
      </FormField>

      <FormField label="Type" htmlFor="accountType">
        <select
          id="accountType"
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value as AccountType)}
          className="h-8 rounded-md border border-input bg-background px-3 text-sm"
        >
          {ACCOUNT_TYPES.map((t) => (
            <option key={t} value={t}>
              {LABELS[t]}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        label={isLiability ? "Amount currently owed" : "Opening balance"}
        htmlFor="openingBalance"
        hint={isLiability ? "Enter as a positive number" : undefined}
      >
        <Input
          type="number"
          step="any"
          name="openingBalance"
          defaultValue={account ? Math.abs(account.openingBalanceMinor) / 100 : 0}
          className="tabular-nums"
        />
      </FormField>

      {isLiability && (
        <FormField label="Interest rate %" htmlFor="interestRate">
          <Input type="number" step="any" name="interestRate" className="tabular-nums" />
        </FormField>
      )}

      {(type === "credit_card" || type === "revolving_credit") && (
        <FormField label="Credit limit" htmlFor="creditLimit">
          <Input type="number" step="any" name="creditLimit" className="tabular-nums" />
        </FormField>
      )}

      {type === "loan" && (
        <>
          <FormField label="Original loan amount" htmlFor="originalAmount">
            <Input type="number" step="any" name="originalAmount" className="tabular-nums" />
          </FormField>
          <FormField label="EMI amount" htmlFor="emiAmount">
            <Input type="number" step="any" name="emiAmount" className="tabular-nums" />
          </FormField>
          <FormField label="Tenure (months)" htmlFor="tenureMonths">
            <Input type="number" name="tenureMonths" className="tabular-nums" />
          </FormField>
        </>
      )}

      {type === "receivable" && (
        <FormFieldAction label="Include in net worth">
          <div className="flex h-8 items-center gap-2">
            <input
              type="checkbox"
              name="includeInNetWorth"
              id="includeInNetWorth"
              className="size-4"
              defaultChecked={account ? !account.excludeFromNetWorth : undefined}
            />
            <label htmlFor="includeInNetWorth" className="text-sm font-medium">
              Include in net worth
            </label>
          </div>
        </FormFieldAction>
      )}

      <FormFieldAction label={isEdit ? "Save" : "Add account"}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : isEdit ? "Save" : "Add account"}
        </Button>
      </FormFieldAction>

      {state.error && (
        <p role="alert" className="text-sm text-destructive sm:col-span-4">
          {state.error}
        </p>
      )}
    </form>
  );
}
