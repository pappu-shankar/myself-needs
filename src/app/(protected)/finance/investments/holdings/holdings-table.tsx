"use client";

import { useMemo, useState } from "react";
import type { getHoldingsWithValue } from "@/modules/finance";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { GainLoss } from "@/components/ui/gain-loss";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatMoney, formatMoneyAmount, formatPercent } from "@/lib/format";
import { HoldingActions } from "./holding-actions";

type Holding = ReturnType<typeof getHoldingsWithValue>[number];

/** Holdings can be priced in different currencies, so the filtered total is
 * kept per currency rather than summed into one number — adding a dollar
 * position to a rupee one is the bug the currency column exists to prevent. */
function totalsByCurrency(holdings: Holding[]): { currency: string; minor: number }[] {
  const totals = new Map<string, number>();
  for (const h of holdings) {
    totals.set(h.currency, (totals.get(h.currency) ?? 0) + h.currentValueMinor);
  }
  return [...totals.entries()]
    .map(([currency, minor]) => ({ currency, minor }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
}

const BASIS_LABEL = {
  valuation: "market",
  accrual: "accrued est.",
  balance: "balance",
  net_invested: "net invested",
} as const;

const STANDALONE = "__standalone__";
const ALL = "__all__";

function typeLabel(type: string) {
  return type.replace(/_/g, " ");
}

function Xirr({ rate }: { rate: number | null }) {
  if (rate === null) return <>{formatPercent(rate, 1)}</>;
  return <GainLoss value={rate}>{formatPercent(Math.abs(rate), 1)}</GainLoss>;
}

function CurrentValue({ holding: h }: { holding: Holding }) {
  if (h.missing === "units") return <span className="text-destructive">Add units</span>;
  if (h.missing === "price") return <span className="text-muted-foreground">No price yet</span>;
  return (
    <>
      {formatMoneyAmount({ minor: h.currentValueMinor, currency: h.currency })}
      <span className="ml-1 text-xs text-muted-foreground">
        ({h.closed ? "closed" : BASIS_LABEL[h.basis]})
      </span>
      {h.maturedOn && (
        <span className="block text-xs text-destructive">
          Matured on {h.maturedOn} — record the payout
        </span>
      )}
    </>
  );
}

export function HoldingsTable({
  holdings,
  goalNameById,
  accounts,
  schemeTemplates,
  goals,
}: {
  holdings: Holding[];
  goalNameById: Map<number, string>;
  accounts: { id: number; name: string }[];
  schemeTemplates: { id: number; name: string }[];
  goals: { id: number; name: string }[];
}) {
  const [accountFilter, setAccountFilter] = useState(ALL);
  const [typeFilter, setTypeFilter] = useState(ALL);

  const accountOptions = useMemo(() => {
    const names = new Set(
      holdings.map((h) => h.accountName).filter((n): n is string => n !== null),
    );
    return Array.from(names).sort();
  }, [holdings]);

  const typeOptions = useMemo(
    () => Array.from(new Set(holdings.map((h) => h.type))).sort(),
    [holdings],
  );

  const hasStandalone = holdings.some((h) => h.accountName === null);

  const filtered = useMemo(
    () =>
      holdings.filter((h) => {
        const accountMatch =
          accountFilter === ALL ||
          (accountFilter === STANDALONE ? h.accountName === null : h.accountName === accountFilter);
        const typeMatch = typeFilter === ALL || h.type === typeFilter;
        return accountMatch && typeMatch;
      }),
    [holdings, accountFilter, typeFilter],
  );

  const filteredTotals = useMemo(() => totalsByCurrency(filtered), [filtered]);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <FormField label="Account" htmlFor="holdingsAccountFilter">
          <NativeSelect
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="w-full"
          >
            <option value={ALL}>All accounts</option>
            {hasStandalone && <option value={STANDALONE}>Standalone</option>}
            {accountOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Type" htmlFor="holdingsTypeFilter">
          <NativeSelect
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full"
          >
            <option value={ALL}>All types</option>
            {typeOptions.map((type) => (
              <option key={type} value={type} className="capitalize">
                {typeLabel(type)}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <div className="flex items-end pb-1.5 text-sm">
          <span className="text-muted-foreground">
            {filtered.length} of {holdings.length} holdings ·{" "}
            {filteredTotals.map(({ currency, minor }, i) => (
              <span key={currency} className="tabular-nums">
                {i > 0 && " · "}
                {formatMoney({ minor, currency })}
              </span>
            ))}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching holdings"
          description="Try a different account or type filter."
        />
      ) : (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Type</TableHead>
                <TableHead className="hidden md:table-cell">Account</TableHead>
                <TableHead className="hidden lg:table-cell">Goal</TableHead>
                <TableHead className="text-right">Current value</TableHead>
                <TableHead className="hidden text-right md:table-cell">XIRR</TableHead>
                <TableHead className="w-14">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((h) => {
                const goalName = h.linkedGoalId ? (goalNameById.get(h.linkedGoalId) ?? "—") : "—";
                return (
                  <TableRow key={h.id}>
                    <TableCell>
                      <span className="font-medium">{h.name}</span>
                      {/* On a phone type, account and return fold under the name. */}
                      <span className="mt-0.5 block text-xs text-muted-foreground capitalize md:hidden">
                        {typeLabel(h.type)} · {h.accountName ?? "Standalone"}
                        {h.xirr !== null && (
                          <>
                            {" · "}
                            <Xirr rate={h.xirr} />
                          </>
                        )}
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground capitalize md:table-cell">
                      {typeLabel(h.type)}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {h.accountName ?? "Standalone"}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground lg:table-cell">
                      {goalName}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <CurrentValue holding={h} />
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">
                      <Xirr rate={h.xirr} />
                    </TableCell>
                    <TableCell className="text-right">
                      <HoldingActions
                        holding={{
                          id: h.id,
                          type: h.type,
                          name: h.name,
                          accountId: h.accountId,
                          interestRate: h.rateBps === null ? undefined : h.rateBps / 100,
                          maturityDate: h.maturityDate,
                          schemeTemplateId: h.schemeTemplateId,
                          isin: h.isin,
                          externalCode: h.externalCode,
                          notes: h.notes,
                          is80cEligible: h.is80cEligible,
                          linkedGoalId: h.linkedGoalId,
                          archivedAt: h.archivedAt,
                        }}
                        accounts={accounts}
                        schemeTemplates={schemeTemplates}
                        goals={goals}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
