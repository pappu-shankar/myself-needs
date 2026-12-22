"use client";

import {
  setAllocationTargetAction,
  type SetAllocationTargetState,
  setDateOfBirthAction,
  type SetDateOfBirthState,
} from "@/modules/finance/actions/config/allocation";
import type { getAllocationReport, getFinanceSettings } from "@/modules/finance";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MoneyFigure } from "../_components/money";
import { useSafeActionState } from "@/lib/use-safe-action-state";

type TargetRow = ReturnType<typeof getAllocationReport>["rows"][number];
type Report = ReturnType<typeof getAllocationReport>;
type Settings = ReturnType<typeof getFinanceSettings>;

const CLASS_LABELS: Record<TargetRow["assetClass"], string> = {
  equity: "Equity",
  debt: "Debt",
  gold: "Gold",
  cash: "Cash",
};

const dobInitial: SetDateOfBirthState = {};

function DateOfBirthForm({ settings }: { settings: Settings }) {
  const [state, formAction, isPending] = useSafeActionState(setDateOfBirthAction, dobInitial);

  return (
    <form action={formAction} className="flex flex-wrap items-start gap-4">
      <FormField
        label="Date of birth"
        htmlFor="dateOfBirth"
        hint="Optional — used to suggest an age-based equity/debt split"
      >
        <Input
          key={settings?.dateOfBirth ?? "none"}
          type="date"
          name="dateOfBirth"
          id="dateOfBirth"
          defaultValue={settings?.dateOfBirth ?? ""}
        />
      </FormField>
      <FormFieldAction label="Save">
        <Button type="submit" variant="outline" disabled={isPending}>
          {isPending ? "Saving…" : "Save"}
        </Button>
      </FormFieldAction>
      <FormNotice error={state.error} className="w-full" />
    </form>
  );
}

const targetInitial: SetAllocationTargetState = {};

function TargetRowForm({ row }: { row: TargetRow }) {
  const [state, formAction, isPending] = useSafeActionState(
    setAllocationTargetAction,
    targetInitial,
  );
  const isOver = row.variance !== null && row.variance > 0.5;
  const isUnder = row.variance !== null && row.variance < -0.5;
  const current =
    row.currentPercentage === null ? "—" : formatPercent(row.currentPercentage / 100, 1);

  return (
    <TableRow>
      <TableCell>
        {CLASS_LABELS[row.assetClass]}
        {/* On a phone the current share folds under the name. */}
        <span className="block text-xs text-muted-foreground tabular-nums md:hidden">
          Current {current}
        </span>
      </TableCell>
      <TableCell className="hidden text-right tabular-nums md:table-cell">{current}</TableCell>
      <TableCell>
        <form action={formAction} className="flex items-center justify-end gap-2">
          <input type="hidden" name="assetClass" value={row.assetClass} />
          <Input
            key={row.targetPercentage}
            type="number"
            step="any"
            min="0"
            max="100"
            name="targetPercentage"
            aria-label={`Target percentage for ${row.assetClass}`}
            defaultValue={row.targetPercentage.toFixed(1)}
            className="w-20 text-right tabular-nums"
          />
          <Button type="submit" variant="ghost" size="sm" disabled={isPending}>
            {isPending ? "…" : "Save"}
          </Button>
        </form>
        <FormNotice error={state.error} className="mt-1" />
      </TableCell>
      <TableCell
        className={cn("text-right tabular-nums", (isOver || isUnder) && "text-destructive")}
      >
        {row.variance === null
          ? "—"
          : `${row.variance > 0 ? "+" : ""}${formatPercent(row.variance / 100, 1)}`}
        {!row.isCustom && <span className="ml-1 text-xs text-muted-foreground">(suggested)</span>}
      </TableCell>
    </TableRow>
  );
}

export function AllocationSection({ report, settings }: { report: Report; settings: Settings }) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        A formula-driven starting point, not financial advice — edit any target to make it yours.
      </p>
      <DateOfBirthForm settings={settings} />
      {!report.netWorth.complete ? (
        <p role="status" className="text-sm text-destructive">
          Current split is not shown: net worth is missing a currency conversion rate, so the
          percentages would be wrong. Net worth so far: <MoneyFigure aggregate={report.netWorth} />.
        </p>
      ) : report.netWorth.baseMinor <= 0 ? (
        <p role="status" className="text-sm text-muted-foreground">
          Current split is not shown while net worth is zero or negative.
        </p>
      ) : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Asset class</TableHead>
            <TableHead className="hidden text-right md:table-cell">Current</TableHead>
            <TableHead className="text-right">Target</TableHead>
            <TableHead className="text-right">Variance</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {report.rows.map((row) => (
            <TargetRowForm key={row.assetClass} row={row} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
