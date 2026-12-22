"use client";

import { useState } from "react";
import { todayIso } from "@/lib/dates";
import { formatMoney, toMinor } from "@/lib/format";
import { useActionSuccess } from "@/lib/use-action-success";
import { addTransactionAction } from "@/modules/finance/actions/domain/transactions";
import { addMetricAction } from "@/modules/health/actions/metrics";
import { upsertReadinessCheckinAction } from "@/modules/health/actions/gym/readiness";
import { updateGoalProgressAction } from "@/modules/plans/actions/goals";
import type { ActionState } from "@/modules/core/action/types";
import { useNotify } from "@/components/shell/notices";
import { Alert, FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import type { QuickCaptureOptions } from "./types";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initial: ActionState<void> = {};
const FORM = "grid grid-cols-1 gap-4";

interface FormProps {
  onDone: () => void;
}

function Submit({ pending, children }: { pending: boolean; children: string }) {
  return (
    <Button type="submit" loading={pending} className="min-h-11 w-full sm:w-auto sm:self-end">
      {children}
    </Button>
  );
}

function fieldError(state: ActionState<void>, name: string) {
  return state.fieldErrors?.[name]?.[0];
}

export function ExpenseForm({
  options,
  onDone,
}: FormProps & { options: Pick<QuickCaptureOptions, "accounts" | "categories"> }) {
  const notify = useNotify();
  const [state, formAction, pending] = useSafeActionState(addTransactionAction, initial);
  const [accountId, setAccountId] = useState(String(options.accounts[0]?.id ?? ""));
  const [categoryId, setCategoryId] = useState(String(options.categories[0]?.id ?? ""));
  const [amount, setAmount] = useState("");
  const account = options.accounts.find((a) => String(a.id) === accountId);
  const category = options.categories.find((c) => String(c.id) === categoryId);

  useActionSuccess(state, () => {
    const major = Number(amount);
    const logged =
      account && Number.isFinite(major)
        ? formatMoney({ minor: toMinor(major, account.currency), currency: account.currency })
        : "expense";
    notify({
      tone: "success",
      message: category ? `Logged ${logged} to ${category.name}` : `Logged ${logged}`,
    });
    onDone();
  });

  if (options.accounts.length === 0 || options.categories.length === 0) {
    return (
      <Alert variant="info">
        Add {options.accounts.length === 0 ? "an account" : "an expense category"} in Finance before
        logging expenses.
      </Alert>
    );
  }

  return (
    <form action={formAction} className={FORM}>
      <input type="hidden" name="type" value="expense" />
      <input type="hidden" name="date" value={todayIso()} />
      <FormField
        label={account ? `Amount (${account.currency})` : "Amount"}
        htmlFor="qc-amount"
        error={fieldError(state, "amount")}
        required
      >
        <Input
          type="number"
          inputMode="decimal"
          step="any"
          name="amount"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="tabular-nums"
        />
      </FormField>
      <FormField label="Account" htmlFor="qc-account" error={fieldError(state, "accountId")}>
        <NativeSelect
          name="accountId"
          required
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
        >
          {options.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.currency})
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Category" htmlFor="qc-category" error={fieldError(state, "categoryId")}>
        <NativeSelect
          name="categoryId"
          required
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          {options.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Note" htmlFor="qc-note">
        <Input type="text" name="note" />
      </FormField>
      <FormNotice error={state.error} />
      <Submit pending={pending}>Log expense</Submit>
    </form>
  );
}

export function MetricForm({
  options,
  onDone,
}: FormProps & { options: Pick<QuickCaptureOptions, "metricTypes"> }) {
  const notify = useNotify();
  const [state, formAction, pending] = useSafeActionState(addMetricAction, initial);
  const [type, setType] = useState(options.metricTypes[0]?.value ?? "weight");
  const [value, setValue] = useState("");
  const [label, setLabel] = useState("");
  const selected = options.metricTypes.find((m) => m.value === type);

  useActionSuccess(state, () => {
    const name = type === "custom" ? label || "Metric" : (selected?.label ?? "Metric");
    notify({
      tone: "success",
      message: `Logged ${name.toLowerCase()} ${value}${selected?.unit ? ` ${selected.unit}` : ""}`,
    });
    onDone();
  });

  return (
    <form action={formAction} className={FORM}>
      <input type="hidden" name="date" value={todayIso()} />
      <FormField label="Metric" htmlFor="qc-metric-type" error={fieldError(state, "type")}>
        <NativeSelect name="type" value={type} onChange={(e) => setType(e.target.value)}>
          {options.metricTypes.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      {type === "custom" && (
        <FormField label="Name" htmlFor="qc-metric-label" error={fieldError(state, "label")}>
          <Input
            type="text"
            name="label"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </FormField>
      )}
      <FormField
        label={selected?.unit ? `Value (${selected.unit})` : "Value"}
        htmlFor="qc-metric-value"
        error={fieldError(state, "value")}
        required
      >
        <Input
          type="number"
          inputMode="decimal"
          step="any"
          name="value"
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="tabular-nums"
        />
      </FormField>
      <FormField label="Note" htmlFor="qc-metric-note">
        <Input type="text" name="note" />
      </FormField>
      <FormNotice error={state.error} />
      <Submit pending={pending}>Log metric</Submit>
    </form>
  );
}

const RATINGS = [
  { name: "sleepQuality", label: "Sleep quality", hint: "1 poor, 5 great" },
  { name: "energy", label: "Energy", hint: "1 low, 5 high" },
  { name: "soreness", label: "Soreness", hint: "1 none, 5 worst" },
  { name: "stress", label: "Stress", hint: "1 calm, 5 worst" },
  { name: "motivation", label: "Motivation", hint: "1 low, 5 high" },
] as const;

export function CheckinForm({ onDone }: FormProps) {
  const notify = useNotify();
  const [state, formAction, pending] = useSafeActionState(upsertReadinessCheckinAction, initial);

  useActionSuccess(state, () => {
    notify({ tone: "success", message: "Check-in saved for today" });
    onDone();
  });

  return (
    <form action={formAction} className={FORM}>
      <input type="hidden" name="date" value={todayIso()} />
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
        {RATINGS.map(({ name, label, hint }) => (
          <FormField
            key={name}
            label={label}
            htmlFor={`qc-${name}`}
            hint={hint}
            error={fieldError(state, name)}
          >
            <NativeSelect name={name} defaultValue="3">
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        ))}
      </div>
      <FormField label="Note" htmlFor="qc-checkin-note" error={fieldError(state, "note")}>
        <Input type="text" name="note" />
      </FormField>
      <FormNotice error={state.error} />
      <Submit pending={pending}>Save check-in</Submit>
    </form>
  );
}

export function GoalForm({
  options,
  onDone,
}: FormProps & { options: Pick<QuickCaptureOptions, "goals"> }) {
  const notify = useNotify();
  const [state, formAction, pending] = useSafeActionState(updateGoalProgressAction, initial);
  const [goalId, setGoalId] = useState(String(options.goals[0]?.id ?? ""));
  // The box starts at the goal's current progress; once edited it is the person's.
  const [typed, setTyped] = useState<Record<string, string>>({});
  const goal = options.goals.find((g) => String(g.id) === goalId);
  const progress = typed[goalId] ?? String(goal?.progressPercent ?? 0);

  useActionSuccess(state, () => {
    notify({ tone: "success", message: `${goal?.name ?? "Goal"} is now at ${progress}%` });
    onDone();
  });

  if (options.goals.length === 0) {
    return <Alert variant="info">No goals to update yet. Add one under Plans.</Alert>;
  }

  return (
    <form action={formAction} className={FORM}>
      <FormField label="Goal" htmlFor="qc-goal" error={fieldError(state, "id")}>
        <NativeSelect name="id" required value={goalId} onChange={(e) => setGoalId(e.target.value)}>
          {options.goals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField
        label="Progress (%)"
        htmlFor="qc-progress"
        error={fieldError(state, "progressPercent")}
      >
        <Input
          type="number"
          inputMode="decimal"
          step="any"
          min={0}
          max={100}
          name="progressPercent"
          value={progress}
          onChange={(e) => setTyped((t) => ({ ...t, [goalId]: e.target.value }))}
          className="tabular-nums"
        />
      </FormField>
      <FormNotice error={state.error} />
      <Submit pending={pending}>Update goal</Submit>
    </form>
  );
}
