"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import { todayIso } from "@/lib/dates";
import { useActionSuccess } from "@/lib/use-action-success";
import {
  addCashFlowAction,
  type AddCashFlowState,
  addValuationAction,
  type AddValuationState,
  refreshNavAction,
  type RefreshNavState,
  voidCashFlowAction,
  correctCashFlowAction,
} from "@/modules/finance/actions/domain/investments";
import {
  CASH_FLOW_TYPES,
  UNIT_PRICED_TYPES,
  type CashFlowType,
  type InvestmentType,
} from "@/modules/finance/types";
import type {
  getHoldingsWithValue,
  getCashFlowsForHolding,
  getValuationsForHolding,
} from "@/modules/finance";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MoreHorizontalIcon, PencilIcon, Undo2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";
import { formatMoney, toMajor } from "@/lib/format";
import { ProvenanceBadge } from "../../_components/money";
import { fromUnitsScaled, PRICE_SCALE } from "@/modules/finance/service/utility/units";

type Holding = ReturnType<typeof getHoldingsWithValue>[number];
type CashFlow = ReturnType<typeof getCashFlowsForHolding>[number];
type Valuation = ReturnType<typeof getValuationsForHolding>[number];

/** Units are stored scaled by UNITS_SCALE (1e6); four decimals is what a
 * mutual-fund statement shows. */
function formatUnits(unitsScaled: number) {
  return fromUnitsScaled(unitsScaled).toLocaleString("en-IN", { maximumFractionDigits: 4 });
}

/** A price is scaled by PRICE_SCALE (1e6) independently of its currency's
 * exponent — a NAV is quoted to four decimals even in a 2-decimal currency —
 * so it is not a money amount and does not go through `formatMoney`. */
function formatPrice(priceScaled: number, currency: string) {
  const major = priceScaled / PRICE_SCALE;
  return `${major.toLocaleString(currency === "INR" ? "en-IN" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  })} ${currency}`;
}

const cashFlowInitial: AddCashFlowState = {};
const valuationInitial: AddValuationState = {};
const refreshInitial: RefreshNavState = {};

/** Flows that buy or sell units — units are required for these on unit-priced holdings. */
const UNIT_FLOWS = new Set<CashFlowType>(["contribution", "redemption", "maturity"]);

function flowTypeLabel(holdingType: InvestmentType, flowType: CashFlowType) {
  // Govt schemes: `interest` = credited into the scheme (raises the balance),
  // `dividend` = interest paid out to you. See computeSchemeBalance.
  if (holdingType === "govt_scheme") {
    if (flowType === "interest") return "Interest credited";
    if (flowType === "dividend") return "Interest paid out";
  }
  if (flowType === "redemption")
    return UNIT_PRICED_TYPES.has(holdingType) ? "Sell / redeem" : "Withdrawal";
  if (flowType === "contribution")
    return UNIT_PRICED_TYPES.has(holdingType) ? "Buy / invest" : "Deposit / contribution";
  return flowType[0].toUpperCase() + flowType.slice(1);
}

function CashFlowRowActions({
  cashFlow,
  holdingType,
}: {
  cashFlow: CashFlow;
  holdingType: InvestmentType;
}) {
  const [dialog, setDialog] = useState<"void" | "correct" | null>(null);
  const [voidState, voidAction, voidPending] = useActionState(voidCashFlowAction, cashFlowInitial);
  const [correctState, correctAction, correctPending] = useActionState(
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
            {voidState.error && !voidState.fieldErrors && (
              <p role="alert" className="text-sm text-destructive">
                {voidState.error}
              </p>
            )}
            <Button type="submit" variant="destructive" disabled={voidPending}>
              {voidPending ? "Voiding…" : "Void cash flow"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "correct"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="sm:max-w-2xl">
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
              <select
                id={`${idPrefix}-type`}
                name="flowType"
                value={flowType}
                onChange={(e) => setFlowType(e.target.value as CashFlowType)}
                className="h-8 rounded-md border border-input bg-background px-3 text-sm"
              >
                {CASH_FLOW_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {flowTypeLabel(holdingType, t)}
                  </option>
                ))}
              </select>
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
              <Button type="submit" disabled={correctPending}>
                {correctPending ? "Saving…" : "Save correction"}
              </Button>
            </FormFieldAction>
            {correctState.error && !correctState.fieldErrors && (
              <p role="alert" className="text-sm text-destructive sm:col-span-4">
                {correctState.error}
              </p>
            )}
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CashFlowSection({
  holdingId,
  holdingType,
  cashFlows,
}: {
  holdingId: number;
  holdingType: InvestmentType;
  cashFlows: CashFlow[];
}) {
  const [state, formAction, isPending] = useActionState(addCashFlowAction, cashFlowInitial);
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
                title={cf.voidedAt ? `Voided: ${cf.voidReason ?? ""}` : undefined}
              >
                <TableCell className="tabular-nums">{cf.date}</TableCell>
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
          <select
            id={`cf-type-${holdingId}`}
            name="flowType"
            value={flowType}
            onChange={(e) => setFlowType(e.target.value as CashFlowType)}
            className="h-8 rounded-md border border-input bg-background px-3 text-sm"
          >
            {CASH_FLOW_TYPES.map((t) => (
              <option key={t} value={t}>
                {flowTypeLabel(holdingType, t)}
              </option>
            ))}
          </select>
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
          <Button type="submit" disabled={isPending}>
            {isPending ? "Adding…" : "Add cash flow"}
          </Button>
        </FormFieldAction>
        {state.error && !state.fieldErrors && (
          <p role="alert" className="text-sm text-destructive sm:col-span-5">
            {state.error}
          </p>
        )}
      </form>
    </div>
  );
}

function ValuationSection({
  holdingId,
  valuations,
  externalCode,
}: {
  holdingId: number;
  valuations: Valuation[];
  externalCode: string | null;
}) {
  const [state, formAction, isPending] = useActionState(addValuationAction, valuationInitial);
  const formRef = useRef<HTMLFormElement>(null);
  useActionSuccess(state, () => formRef.current?.reset());
  const [refreshState, refreshAction, isRefreshing] = useActionState(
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
            <Button type="submit" variant="outline" size="sm" disabled={isRefreshing}>
              {isRefreshing ? "Refreshing…" : "Refresh NAV"}
            </Button>
          </form>
        )}
      </div>
      {refreshState.error && (
        <p role="alert" className="mb-2 text-sm text-destructive">
          {refreshState.error}
        </p>
      )}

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
          <Button type="submit" disabled={isPending}>
            {isPending ? "Adding…" : "Add valuation"}
          </Button>
        </FormFieldAction>
        {state.error && !state.fieldErrors && (
          <p role="alert" className="text-sm text-destructive sm:col-span-3">
            {state.error}
          </p>
        )}
      </form>
    </div>
  );
}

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
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            className="h-8 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-auto"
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
          </select>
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
