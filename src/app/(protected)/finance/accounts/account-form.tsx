"use client";

import { useState } from "react";
import { addAccountAction, editAccountAction } from "@/modules/finance/actions/domain/accounts";
import type { ActionState } from "@/modules/core/action/types";
import { ACCOUNT_TYPES, type AccountType } from "@/modules/finance/contracts";
import { useActionSuccess } from "@/lib/use-action-success";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { toMajor } from "@/lib/format";
import { useSafeActionState } from "@/lib/use-safe-action-state";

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
  const initialState: ActionState = {};
  const [state, formAction, isPending] = useSafeActionState(action, initialState);
  const [type, setType] = useState<AccountType>(account?.type ?? "checking");
  const isLiability = LIABILITY_TYPES.has(type);
  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {isEdit && <input type="hidden" name="id" value={account.id} />}

      <FormField label="Name" htmlFor="name" required className="sm:col-span-2">
        <Input type="text" name="name" required defaultValue={account?.name} />
      </FormField>

      <FormField label="Type" htmlFor="accountType">
        <NativeSelect
          id="accountType"
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value as AccountType)}
        >
          {ACCOUNT_TYPES.map((t) => (
            <option key={t} value={t}>
              {LABELS[t]}
            </option>
          ))}
        </NativeSelect>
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
          defaultValue={
            account ? toMajor(Math.abs(account.openingBalanceMinor), account.currency) : 0
          }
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
        <Choice
          name="includeInNetWorth"
          label="Include in net worth"
          className="sm:col-span-2"
          defaultChecked={account ? !account.excludeFromNetWorth : undefined}
        />
      )}

      <FormNotice error={state.error} className="sm:col-span-2" />
      <Button
        type="submit"
        loading={isPending}
        className="self-end sm:col-span-2 sm:justify-self-end"
      >
        {isEdit ? "Save" : "Add account"}
      </Button>
    </form>
  );
}
