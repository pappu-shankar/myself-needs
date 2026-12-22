"use client";

import { useOptimisticAction } from "@/lib/use-optimistic-action";
// Import directly from actions.ts, not the module's index.ts barrel — see
// docs/architecture/system-design.md.
import { setGoalProgressInstantAction } from "@/modules/plans/actions/goals";
import type { Goal, GoalPriority } from "@/modules/plans/contracts";
import { TableCell, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/format";

const PRIORITY_LABELS: Record<GoalPriority, string> = {
  must_have: "Must have",
  important: "Important",
  aspirational: "Aspirational",
};

/** A holding linked to this goal, as the app layer composes it from finance. */
export interface LinkedHolding {
  name: string;
  currentValueMinor: number;
  currency: string;
}

function sumByCurrency(holdings: LinkedHolding[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const holding of holdings) {
    totals.set(holding.currency, (totals.get(holding.currency) ?? 0) + holding.currentValueMinor);
  }
  return totals;
}

function ProgressBar({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-primary" style={{ width: `${clamped}%` }} />
    </div>
  );
}

function ProgressForm({ goal }: { goal: Goal }) {
  const committed = goal.progressPercent ?? 0;
  const {
    state: percent,
    pending,
    perform,
  } = useOptimisticAction(
    committed,
    (_current, next: number) => next,
    (next) => setGoalProgressInstantAction({ id: goal.id, progressPercent: next }),
  );

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const raw = new FormData(event.currentTarget).get("progressPercent");
    // A blank box means 0, as on the server.
    const next = raw === null || raw === "" ? 0 : Number(raw);
    if (!Number.isFinite(next)) return;
    perform(next);
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <ProgressBar percent={percent} />
        <span role="status" className="sr-only">
          {goal.name} progress {percent} percent
        </span>
        <form onSubmit={save} className="flex items-center gap-1">
          <Input
            key={committed}
            type="number"
            step="any"
            min="0"
            max="100"
            name="progressPercent"
            defaultValue={percent}
            aria-label={`Progress percent for ${goal.name}`}
            className="w-16 text-right tabular-nums"
          />
          <Button type="submit" variant="ghost" disabled={pending}>
            Save
          </Button>
        </form>
      </div>
    </div>
  );
}

export function GoalRow({ goal, linkedHoldings }: { goal: Goal; linkedHoldings: LinkedHolding[] }) {
  /**
   * Progress is measured only against the holdings denominated in the goal's
   * own currency. Adding a dollar holding's minor units to a rupee target
   * would read as a 100× windfall, and converting it here would mean inventing
   * an FX rate — so anything in another currency is listed separately instead
   * of folded in. See docs/architecture/data-model.md.
   */
  const byCurrency = sumByCurrency(linkedHoldings);
  const linkedValueMinor = byCurrency.get(goal.currency) ?? 0;
  const otherCurrencies = [...byCurrency].filter(([currency]) => currency !== goal.currency);
  const targetMinor = goal.targetAmountMinor;
  const financialPercent =
    targetMinor && targetMinor > 0 ? (linkedValueMinor / targetMinor) * 100 : null;

  return (
    <TableRow>
      <TableCell className="whitespace-normal md:whitespace-nowrap">
        <span className="font-medium">{goal.name}</span>
        {/* On a phone priority, target date and note fold under the name. */}
        <span className="block text-xs text-muted-foreground md:hidden">
          {PRIORITY_LABELS[goal.priority]}
          {goal.targetDate ? ` · by ${goal.targetDate}` : ""}
        </span>
        {goal.note && (
          <span className="block text-xs text-muted-foreground md:hidden">{goal.note}</span>
        )}
      </TableCell>
      <TableCell className="hidden text-muted-foreground md:table-cell">
        {PRIORITY_LABELS[goal.priority]}
      </TableCell>
      <TableCell className="hidden tabular-nums md:table-cell">{goal.targetDate ?? "—"}</TableCell>
      <TableCell className="whitespace-normal md:whitespace-nowrap">
        {goal.type === "financial" ? (
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              {financialPercent !== null && <ProgressBar percent={financialPercent} />}
              <span className="text-sm tabular-nums">
                {linkedHoldings.length === 0
                  ? targetMinor
                    ? `Target ${formatMoney({ minor: targetMinor, currency: goal.currency })} · No linked holdings`
                    : "No linked holdings"
                  : `${formatMoney({ minor: linkedValueMinor, currency: goal.currency })}${
                      targetMinor
                        ? ` / ${formatMoney({ minor: targetMinor, currency: goal.currency })}`
                        : ""
                    }`}
              </span>
            </div>
            {linkedHoldings.length > 0 && (
              <span className="text-xs text-muted-foreground">
                {linkedHoldings.map((h) => h.name).join(", ")}
              </span>
            )}
            {otherCurrencies.length > 0 && (
              <span className="text-xs text-muted-foreground">
                Not counted toward this {goal.currency} target:{" "}
                {otherCurrencies
                  .map(([currency, minor]) => formatMoney({ minor, currency }))
                  .join(", ")}
              </span>
            )}
          </div>
        ) : (
          <ProgressForm goal={goal} />
        )}
      </TableCell>
      <TableCell className="hidden text-muted-foreground md:table-cell">
        {goal.note ?? ""}
      </TableCell>
    </TableRow>
  );
}
