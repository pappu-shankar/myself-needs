"use client";

import { useRef } from "react";
import { todayIso } from "@/lib/dates";
import { useActionSuccess } from "@/lib/use-action-success";
import {
  addValuationAction,
  refreshNavAction,
  type AddValuationState,
  type RefreshNavState,
} from "@/modules/finance/actions/domain/investments";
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
import { formatPrice, type Valuation } from "./holding-format";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const valuationInitial: AddValuationState = {};
const refreshInitial: RefreshNavState = {};

export function ValuationSection({
  holdingId,
  valuations,
  externalCode,
}: {
  holdingId: number;
  valuations: Valuation[];
  externalCode: string | null;
}) {
  const [state, formAction, isPending] = useSafeActionState(addValuationAction, valuationInitial);
  const formRef = useRef<HTMLFormElement>(null);
  useActionSuccess(state, () => formRef.current?.reset());
  const [refreshState, refreshAction, isRefreshing] = useSafeActionState(
    refreshNavAction,
    refreshInitial,
  );

  return (
    <div className="mt-6">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-medium">Valuations</h3>
        {externalCode && (
          <form action={refreshAction}>
            <input type="hidden" name="holdingId" value={holdingId} />
            <Button type="submit" variant="outline" size="sm" loading={isRefreshing}>
              Refresh NAV
            </Button>
          </form>
        )}
      </div>
      <FormNotice error={refreshState.error} className="mb-2" />

      {valuations.length === 0 ? (
        <p className="mb-3 text-sm text-muted-foreground">No valuations recorded yet.</p>
      ) : (
        <Table className="mb-3">
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Price / unit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {valuations.map((v) => (
              <TableRow key={v.id}>
                <TableCell className="tabular-nums">{v.date}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatPrice(v.priceScaled, v.priceCurrency)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <form
        ref={formRef}
        action={formAction}
        className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3"
      >
        <input type="hidden" name="holdingId" value={holdingId} />
        <FormField
          label="Date"
          htmlFor={`val-date-${holdingId}`}
          required
          hint="One price per day; re-entering a day replaces it"
          error={state.fieldErrors?.date?.[0]}
        >
          <Input
            type="date"
            id={`val-date-${holdingId}`}
            name="date"
            required
            defaultValue={todayIso()}
          />
        </FormField>
        <FormField
          label="Price / unit"
          htmlFor={`val-price-${holdingId}`}
          required
          error={state.fieldErrors?.pricePerUnit?.[0]}
        >
          <Input
            type="number"
            id={`val-price-${holdingId}`}
            step="any"
            min="0"
            name="pricePerUnit"
            required
            className="tabular-nums"
          />
        </FormField>
        <FormFieldAction label="Add valuation">
          <Button type="submit" loading={isPending}>
            {"Add valuation"}
          </Button>
        </FormFieldAction>
        <FormNotice error={state.fieldErrors ? undefined : state.error} className="sm:col-span-3" />
      </form>
    </div>
  );
}
