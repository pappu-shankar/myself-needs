"use client";

import { useMemo, useState } from "react";
import { UNIT_PRICED_TYPES } from "@/modules/finance/contracts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { CashFlowSection } from "./cash-flow-section";
import { formatUnits } from "@/modules/finance/contracts";
import type { CashFlow, Holding, Valuation } from "./holding-format";
import { ValuationSection } from "./valuation-section";

/** Units held and anything the value is waiting on — shown above the ledger. */
function HoldingStatus({ holding }: { holding: Holding }) {
  const isUnitPriced = UNIT_PRICED_TYPES.has(holding.type);
  const notes: { text: string; tone: "warning" | "muted" }[] = [];
  if (holding.missing === "units") {
    notes.push({
      text: "Add units: record a buy with the number of units so this holding can be valued. Until then it counts as 0 in totals.",
      tone: "warning",
    });
  } else if (holding.missing === "price") {
    notes.push({ text: "No price recorded yet — add a valuation below.", tone: "warning" });
  }
  if (holding.maturedOn) {
    notes.push({
      text: `Matured on ${holding.maturedOn} — record the payout. Valued at its maturity amount until then.`,
      tone: "warning",
    });
  }
  if (holding.closed) notes.push({ text: "Closed — fully paid out or redeemed.", tone: "muted" });

  if (!isUnitPriced && notes.length === 0) return null;
  return (
    <div className="mb-4 flex flex-col gap-1 text-sm">
      {isUnitPriced && holding.unitsScaled !== null && (
        <p className="text-muted-foreground">
          Units held:{" "}
          <span className="text-foreground tabular-nums">{formatUnits(holding.unitsScaled)}</span>
        </p>
      )}
      {notes.map((n) => (
        <p
          key={n.text}
          className={n.tone === "warning" ? "text-destructive" : "text-muted-foreground"}
        >
          {n.text}
        </p>
      ))}
    </div>
  );
}

export function HoldingDetail({
  holdings,
  cashFlowsByHolding,
  valuationsByHolding,
}: {
  holdings: Holding[];
  cashFlowsByHolding: Record<number, CashFlow[]>;
  valuationsByHolding: Record<number, Valuation[]>;
}) {
  const [selectedId, setSelectedId] = useState<number | undefined>(holdings[0]?.id);
  const holding = useMemo(() => holdings.find((h) => h.id === selectedId), [holdings, selectedId]);

  const groupedByAccount = useMemo(() => {
    const groups = new Map<string, Holding[]>();
    for (const h of holdings) {
      const key = h.accountName ?? "Standalone";
      const group = groups.get(key);
      if (group) group.push(h);
      else groups.set(key, [h]);
    }
    return Array.from(groups.entries()).sort(([a], [b]) =>
      a === "Standalone" ? 1 : b === "Standalone" ? -1 : a.localeCompare(b),
    );
  }, [holdings]);

  if (holdings.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">Holding detail</CardTitle>
      </CardHeader>
      <CardContent>
        <FormField label="Holding" htmlFor="holdingPicker" className="mb-4">
          <NativeSelect
            value={selectedId}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            className="w-full sm:w-auto"
          >
            {groupedByAccount.map(([accountName, group]) => (
              <optgroup key={accountName} label={accountName}>
                {group.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </NativeSelect>
        </FormField>

        {holding && (
          <>
            <HoldingStatus holding={holding} />
            {UNIT_PRICED_TYPES.has(holding.type) ? (
              <ValuationSection
                holdingId={holding.id}
                valuations={valuationsByHolding[holding.id] ?? []}
                externalCode={holding.externalCode}
              />
            ) : null}
            <div className={UNIT_PRICED_TYPES.has(holding.type) ? "mt-6" : ""}>
              <CashFlowSection
                holdingId={holding.id}
                holdingType={holding.type}
                cashFlows={cashFlowsByHolding[holding.id] ?? []}
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
