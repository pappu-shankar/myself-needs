"use client";

import { useRef, useState } from "react";
import { todayIso } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { useActionSuccess } from "@/lib/use-action-success";
import {
  addCashFlowAction,
  type AddCashFlowState,
} from "@/modules/finance/actions/domain/investments";
import {
  CASH_FLOW_TYPES,
  UNIT_PRICED_TYPES,
  type CashFlowType,
  type InvestmentType,
} from "@/modules/finance/contracts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/alert";
import { FormField, FormFieldAction } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ProvenanceBadge } from "../../_components/money";
import { CashFlowRowActions } from "./cash-flow-row-actions";
import { formatUnits } from "@/modules/finance/contracts";
import { flowTypeLabel, UNIT_FLOWS, type CashFlow } from "./holding-format";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const cashFlowInitial: AddCashFlowState = {};

export function CashFlowSection({
  holdingId,
  holdingType,
  cashFlows,
}: {
  holdingId: number;
  holdingType: InvestmentType;
  cashFlows: CashFlow[];
}) {
  const [state, formAction, isPending] = useSafeActionState(addCashFlowAction, cashFlowInitial);
  const [flowType, setFlowType] = useState<CashFlowType>("contribution");
  const formRef = useRef<HTMLFormElement>(null);
  useActionSuccess(state, () => {
    formRef.current?.reset();
    setFlowType("contribution");
  });

  const isUnitPriced = UNIT_PRICED_TYPES.has(holdingType);
  const needsUnits = isUnitPriced && UNIT_FLOWS.has(flowType);
  const fieldError = (name: string) => state.fieldErrors?.[name]?.[0];

  return (
    <div>
      <h3 className="mb-2 text-sm font-medium">Cash flows</h3>
      {cashFlows.length === 0 ? (
        <p className="mb-3 text-sm text-muted-foreground">No cash flows logged yet.</p>
      ) : (
        <Table className="mb-3">
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              {isUnitPriced && <TableHead className="text-right">Units</TableHead>}
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {cashFlows.map((cf) => (
              <TableRow
                key={cf.id}
                className={cf.voidedAt ? "text-muted-foreground line-through" : undefined}
              >
                <TableCell className="tabular-nums">
                  {cf.date}
                  {cf.voidedAt && (
                    <span className="block text-xs no-underline">
                      Voided: {cf.voidReason ?? ""}
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {flowTypeLabel(holdingType, cf.flowType)}
                </TableCell>
                {isUnitPriced && (
                  <TableCell className="text-right tabular-nums">
                    {cf.unitsScaled === null
                      ? "—"
                      : `${cf.unitsScaled > 0 ? "+" : "−"}${formatUnits(Math.abs(cf.unitsScaled))}`}
                  </TableCell>
                )}
                <TableCell className="text-right tabular-nums">
                  {cf.amountMinor < 0 ? "invested " : "received "}
                  {formatMoney({ minor: Math.abs(cf.amountMinor), currency: cf.currency })}
                  <ProvenanceBadge
                    source={cf.source}
                    method={cf.method}
                    confidence={cf.confidence}
                  />
                </TableCell>
                <TableCell className="text-right">
                  {cf.voidedAt ? null : (
                    <CashFlowRowActions cashFlow={cf} holdingType={holdingType} />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <form
        ref={formRef}
        action={formAction}
        className="grid grid-cols-1 items-start gap-3 sm:grid-cols-5"
      >
        <input type="hidden" name="holdingId" value={holdingId} />
        <FormField
          label="Date"
          htmlFor={`cf-date-${holdingId}`}
          required
          error={fieldError("date")}
        >
          <Input
            type="date"
            id={`cf-date-${holdingId}`}
            name="date"
            required
            defaultValue={todayIso()}
          />
        </FormField>
        <FormField label="Flow type" htmlFor={`cf-type-${holdingId}`}>
          <NativeSelect
            id={`cf-type-${holdingId}`}
            name="flowType"
            value={flowType}
            onChange={(e) => setFlowType(e.target.value as CashFlowType)}
          >
            {CASH_FLOW_TYPES.map((t) => (
              <option key={t} value={t}>
                {flowTypeLabel(holdingType, t)}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          label="Amount (₹)"
          htmlFor={`cf-amount-${holdingId}`}
          required
          hint={flowType === "contribution" ? "Money you put in" : "Money you received"}
          error={fieldError("amount")}
        >
          <Input
            type="number"
            id={`cf-amount-${holdingId}`}
            step="0.01"
            min="0.01"
            name="amount"
            required
            className="tabular-nums"
          />
        </FormField>
        {needsUnits ? (
          <FormField
            label="Units"
            htmlFor={`cf-units-${holdingId}`}
            required
            hint={flowType === "contribution" ? "Units bought" : "Units sold"}
            error={fieldError("units")}
          >
            <Input
              type="number"
              id={`cf-units-${holdingId}`}
              step="any"
              min="0"
              name="units"
              required
              className="tabular-nums"
            />
          </FormField>
        ) : (
          <div className="hidden sm:block" />
        )}
        <FormFieldAction label="Add cash flow">
          <Button type="submit" loading={isPending}>
            {"Add cash flow"}
          </Button>
        </FormFieldAction>
        <FormNotice error={state.fieldErrors ? undefined : state.error} className="sm:col-span-5" />
      </form>
    </div>
  );
}
