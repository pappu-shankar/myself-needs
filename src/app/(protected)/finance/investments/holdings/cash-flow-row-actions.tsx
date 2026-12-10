"use client";

import { useState } from "react";
import { MoreHorizontalIcon, PencilIcon, Undo2Icon } from "lucide-react";
import { useActionSuccess } from "@/lib/use-action-success";
import { toMajor } from "@/lib/format";
import {
  correctCashFlowAction,
  voidCashFlowAction,
  type AddCashFlowState,
} from "@/modules/finance/actions/domain/investments";
import {
  CASH_FLOW_TYPES,
  UNIT_PRICED_TYPES,
  fromUnitsScaled,
  type CashFlowType,
  type InvestmentType,
} from "@/modules/finance/contracts";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/alert";
import { FormField, FormFieldAction } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { flowTypeLabel, UNIT_FLOWS, type CashFlow } from "./holding-format";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const cashFlowInitial: AddCashFlowState = {};

export function CashFlowRowActions({
  cashFlow,
  holdingType,
}: {
  cashFlow: CashFlow;
  holdingType: InvestmentType;
}) {
  const [dialog, setDialog] = useState<"void" | "correct" | null>(null);
  const [voidState, voidAction, voidPending] = useSafeActionState(
    voidCashFlowAction,
    cashFlowInitial,
  );
  const [correctState, correctAction, correctPending] = useSafeActionState(
    correctCashFlowAction,
    cashFlowInitial,
  );
  const [flowType, setFlowType] = useState<CashFlowType>(cashFlow.flowType as CashFlowType);
  useActionSuccess(voidState, () => setDialog(null));
  useActionSuccess(correctState, () => setDialog(null));

  const isUnitPriced = UNIT_PRICED_TYPES.has(holdingType);
  const needsUnits = isUnitPriced && UNIT_FLOWS.has(flowType);
  const idPrefix = `cf-${cashFlow.id}`;
  const fieldError = (name: string) => correctState.fieldErrors?.[name]?.[0];

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon className="size-4" />
          <span className="sr-only">Cash flow actions</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setDialog("correct")}>
            <PencilIcon className="size-4" />
            Correct
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setDialog("void")}>
            <Undo2Icon className="size-4" />
            Void
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog === "void"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Void cash flow</DialogTitle>
            <DialogDescription>
              Reverses the {cashFlow.date} entry. It stays in the trail, struck through.
            </DialogDescription>
          </DialogHeader>
          <form action={voidAction} className="grid gap-3">
            <input type="hidden" name="id" value={cashFlow.id} />
            <FormField
              label="Reason"
              htmlFor={`${idPrefix}-void-reason`}
              required
              error={voidState.fieldErrors?.reason?.[0]}
            >
              <Input type="text" id={`${idPrefix}-void-reason`} name="reason" required />
            </FormField>
            <FormNotice error={voidState.fieldErrors ? undefined : voidState.error} />
            <Button type="submit" variant="destructive" loading={voidPending}>
              {"Void cash flow"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "correct"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>Correct cash flow</DialogTitle>
            <DialogDescription>
              The values below replace the original, which is voided.
            </DialogDescription>
          </DialogHeader>
          <form
            action={correctAction}
            className="grid grid-cols-1 items-start gap-3 sm:grid-cols-4"
          >
            <input type="hidden" name="id" value={cashFlow.id} />
            <input type="hidden" name="holdingId" value={cashFlow.holdingId} />
            <FormField
              label="Date"
              htmlFor={`${idPrefix}-date`}
              required
              error={fieldError("date")}
            >
              <Input
                type="date"
                id={`${idPrefix}-date`}
                name="date"
                required
                defaultValue={cashFlow.date}
              />
            </FormField>
            <FormField label="Flow type" htmlFor={`${idPrefix}-type`}>
              <NativeSelect
                id={`${idPrefix}-type`}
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
              label="Amount"
              htmlFor={`${idPrefix}-amount`}
              required
              error={fieldError("amount")}
            >
              <Input
                type="number"
                id={`${idPrefix}-amount`}
                step="0.01"
                min="0.01"
                name="amount"
                required
                className="tabular-nums"
                defaultValue={toMajor(Math.abs(cashFlow.amountMinor), cashFlow.currency)}
              />
            </FormField>
            {needsUnits ? (
              <FormField
                label="Units"
                htmlFor={`${idPrefix}-units`}
                required
                error={fieldError("units")}
              >
                <Input
                  type="number"
                  id={`${idPrefix}-units`}
                  step="any"
                  min="0"
                  name="units"
                  required
                  className="tabular-nums"
                  defaultValue={
                    cashFlow.unitsScaled === null
                      ? undefined
                      : fromUnitsScaled(Math.abs(cashFlow.unitsScaled))
                  }
                />
              </FormField>
            ) : (
              <div className="hidden sm:block" />
            )}
            <FormField
              label="Reason"
              htmlFor={`${idPrefix}-reason`}
              required
              error={fieldError("reason")}
              className="sm:col-span-3"
            >
              <Input type="text" id={`${idPrefix}-reason`} name="reason" required />
            </FormField>
            <FormFieldAction label="Save correction">
              <Button type="submit" loading={correctPending}>
                {"Save correction"}
              </Button>
            </FormFieldAction>
            <FormNotice
              error={correctState.fieldErrors ? undefined : correctState.error}
              className="sm:col-span-4"
            />
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
