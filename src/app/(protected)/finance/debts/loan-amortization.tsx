"use client";

import { useMemo, useState } from "react";
import {
  computeAmortizationSchedule,
  computePrepaymentImpact,
  type AmortizationRow,
} from "@/modules/finance/contracts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { DataTable, type DataTableColumnDef } from "@/components/ui/data-table";
import { formatMoney, formatMoneyAmount, toMinor } from "@/lib/format";
import { NativeSelect } from "@/components/ui/native-select";
import { AmortizationYears } from "./amortization-years";

export interface LoanForAmortization {
  id: number;
  name: string;
  /** The loan's currency — the schedule, the EMI and the extra payment are all
   * in it, so nothing here converts. */
  currency: string;
  outstandingBalanceMinor: number;
  /** Annual rate in integer basis points. */
  rateBps: number;
  emiMinor: number;
}

/** The schedule is entirely in one loan's own currency, so the column
 * formatter is built once per selected loan rather than carrying a currency on
 * every row. */
function buildColumns(currency: string): DataTableColumnDef<AmortizationRow>[] {
  const amount = (minor: number) => formatMoneyAmount({ minor, currency });
  return [
    { accessorKey: "period", header: "EMI #", meta: { width: "80px" } },
    {
      accessorKey: "openingBalanceMinor",
      header: "Opening balance",
      meta: { align: "right" },
      cell: ({ getValue }) => amount(getValue<number>()),
    },
    {
      accessorKey: "interestMinor",
      header: "Interest",
      meta: { align: "right" },
      cell: ({ getValue }) => amount(getValue<number>()),
    },
    {
      accessorKey: "principalMinor",
      header: "Principal",
      meta: { align: "right" },
      cell: ({ getValue }) => amount(getValue<number>()),
    },
    {
      accessorKey: "closingBalanceMinor",
      header: "Closing balance",
      meta: { align: "right" },
      cell: ({ getValue }) => amount(getValue<number>()),
    },
  ];
}

/**
 * Prepayment-impact sandbox reusing the exact same `service/loans.ts`
 * functions as the standalone EMI calculator (docs/prd/finance/calculators.md)
 * — a hypothetical extra payment never touches real data, it only recomputes
 * this schedule client-side.
 */
export function LoanAmortization({ loans }: { loans: LoanForAmortization[] }) {
  const [selectedId, setSelectedId] = useState<number | undefined>(loans[0]?.id);
  /** What the user typed, in major units — the input is a rupee-style field. */
  const [extraPayment, setExtraPayment] = useState(0);

  const loan = loans.find((l) => l.id === selectedId);
  // Converted once, here, at the boundary between the typed figure and the
  // exact-integer schedule maths.
  const extraPaymentMinor = loan ? toMinor(extraPayment, loan.currency) : 0;

  const scheduleInput = useMemo(
    () =>
      loan
        ? {
            outstandingBalanceMinor: loan.outstandingBalanceMinor,
            rateBps: loan.rateBps,
            emiMinor: loan.emiMinor,
          }
        : null,
    [loan],
  );

  const impact = useMemo(() => {
    if (!scheduleInput) return null;
    return computePrepaymentImpact(scheduleInput, extraPaymentMinor);
  }, [scheduleInput, extraPaymentMinor]);

  const baselineOnly = useMemo(() => {
    if (!scheduleInput || extraPaymentMinor > 0) return null;
    return computeAmortizationSchedule(scheduleInput);
  }, [scheduleInput, extraPaymentMinor]);

  const columns = useMemo(() => buildColumns(loan?.currency ?? "INR"), [loan?.currency]);

  if (loans.length === 0) return null;

  const schedule = extraPaymentMinor > 0 ? (impact?.withExtra ?? []) : (baselineOnly ?? []);
  const notAmortizing = schedule.length >= 600;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">Amortization schedule</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-3">
          <FormField label="Loan" htmlFor="loanId">
            <NativeSelect
              id="loanId"
              value={selectedId}
              onChange={(e) => setSelectedId(Number(e.target.value))}
            >
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Hypothetical extra payment / month"
            htmlFor="extraPayment"
            hint="Doesn't affect real data."
          >
            <Input
              type="number"
              step="any"
              min="0"
              id="extraPayment"
              value={extraPayment || ""}
              onChange={(e) => setExtraPayment(Number(e.target.value) || 0)}
              className="tabular-nums"
            />
          </FormField>
        </div>

        {notAmortizing ? (
          <p className="text-sm text-destructive">
            This EMI doesn&apos;t cover the monthly interest — the loan won&apos;t pay off at this
            rate. Try a larger EMI or extra payment.
          </p>
        ) : (
          <>
            {extraPaymentMinor > 0 && impact && loan && (
              <p className="text-sm">
                Saves{" "}
                <span className="font-medium tabular-nums">
                  {formatMoney({ minor: impact.interestSavedMinor, currency: loan.currency })}
                </span>{" "}
                in interest and{" "}
                <span className="font-medium tabular-nums">{impact.monthsSaved}</span> month
                {impact.monthsSaved === 1 ? "" : "s"} of tenure.
              </p>
            )}
            {/* A phone folds the schedule by year; the table needs the width. */}
            <AmortizationYears
              rows={schedule}
              currency={loan?.currency ?? "INR"}
              className="md:hidden"
            />
            <div className="hidden md:block">
              <DataTable
                columns={columns}
                data={schedule}
                emptyTitle="No schedule"
                emptyDescription="This loan has no outstanding balance."
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
