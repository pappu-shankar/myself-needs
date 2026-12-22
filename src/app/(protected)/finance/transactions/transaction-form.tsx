"use client";

import { useState } from "react";
import { todayIso } from "@/lib/dates";
import {
  addTransactionAction,
  type AddTransactionState,
} from "@/modules/finance/actions/domain/transactions";
import { TRANSACTION_TYPES, type TransactionType } from "@/modules/finance/contracts";
import { useActionSuccess } from "@/lib/use-action-success";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: AddTransactionState = {};

interface TransactionFormProps {
  accounts: { id: number; name: string }[];
  categories: { id: number; name: string; type: string }[];
  onSuccess?: () => void;
}

export function TransactionForm({ accounts, categories, onSuccess }: TransactionFormProps) {
  const [state, formAction, isPending] = useSafeActionState(addTransactionAction, initialState);
  const [type, setType] = useState<TransactionType>("expense");

  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      <FormField label="Type" htmlFor="transactionType">
        <NativeSelect
          id="transactionType"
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

      <FormField label={type === "transfer" ? "From account" : "Account"} htmlFor="accountId">
        <NativeSelect id="accountId" name="accountId" required>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>

      {type === "transfer" ? (
        <FormField label="To account" htmlFor="toAccountId">
          <NativeSelect id="toAccountId" name="toAccountId" required>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      ) : (
        <FormField label="Category" htmlFor="categoryId">
          <NativeSelect id="categoryId" name="categoryId" required>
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

      <FormField label="Amount" htmlFor="amount">
        <Input type="number" step="any" name="amount" required className="tabular-nums" />
      </FormField>
      <FormField label="Date" htmlFor="date">
        <Input type="date" name="date" required defaultValue={todayIso()} />
      </FormField>
      <FormField label="Note" htmlFor="note">
        <Input type="text" name="note" />
      </FormField>

      <FormNotice error={state.error} className="sm:col-span-2" />
      <Button
        type="submit"
        loading={isPending}
        className="self-end sm:col-span-2 sm:justify-self-end"
      >
        Add transaction
      </Button>
    </form>
  );
}
