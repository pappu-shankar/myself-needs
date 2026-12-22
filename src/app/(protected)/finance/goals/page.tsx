import type { Metadata } from "next";
import { Target } from "lucide-react";
import { requireUser } from "@/modules/core/session/guard";
import { getGoals, getGoalProgress, getIncomeExpenseReport } from "@/modules/finance";
import { formatMoney, formatPercent } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DetailPage } from "@/components/patterns/page-templates";
import { NoMatches, NoRecords } from "@/components/patterns/list-empty";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { SearchParams } from "@/lib/list-params";
import { FactsCard } from "@/components/ui/side-cards";
import { fmt } from "../_components/overview-format";
import { AddGoal, GoalActions } from "./goal-row-actions";
import { filterGoals, parseGoalStatus, STATUSES, type GoalStatus } from "./list";

export const metadata: Metadata = {
  title: "Goals — Personal Life OS",
};

const PRIORITY_LABEL: Record<string, string> = {
  essential: "Essential",
  important: "Important",
  lifestyle: "Lifestyle",
};

const PRIORITY_VARIANT: Record<string, "destructive" | "warning" | "info"> = {
  essential: "destructive",
  important: "warning",
  lifestyle: "info",
};

function putAsideRows() {
  const month = getIncomeExpenseReport({ months: 1 });
  const recent = getIncomeExpenseReport({ months: 6 });
  const rows = [];
  if (month.totalIncome.complete && month.totalExpense.complete) {
    rows.push({
      label: "Left over this month",
      value: fmt(month.totalIncome.baseMinor - month.totalExpense.baseMinor, month.baseCurrency),
    });
  }
  if (recent.savingsRate !== null) {
    rows.push({
      label: "Savings rate",
      value: formatPercent(recent.savingsRate, 0),
      hint: "last 6 months",
    });
  }
  return rows;
}

const PATH = "/finance/goals";

const STATUS_LABEL: Record<GoalStatus, string> = {
  active: "Active",
  archived: "Archived",
  all: "All",
};

const statusHref = (status: GoalStatus) =>
  status === "active" ? PATH : `${PATH}?status=${status}`;

export default async function GoalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireUser();
  const status = parseGoalStatus((await searchParams).status);
  const all = getGoals({ includeArchived: true });
  const goals = filterGoals(all, status);
  // The empty states offer the same button, so show it once.
  const emptyOffersAdd = all.length === 0 || (goals.length === 0 && status === "active");
  const aside = putAsideRows();

  return (
    <DetailPage
      title="Goals"
      aside={
        aside.length > 0 ? (
          <FactsCard
            title="What you can put aside"
            rows={aside}
            href="/finance/reports"
            link="Reports"
          />
        ) : undefined
      }
      actions={emptyOffersAdd ? undefined : <AddGoal />}
    >
      {all.length > 0 && (
        <SegmentedControl
          label="Filter by status"
          className="self-start"
          value={status}
          options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s], href: statusHref(s) }))}
        />
      )}
      {all.length === 0 ? (
        <NoRecords
          title="No goals yet"
          description="Add your first financial goal to start tracking progress."
          icon={Target}
          action={<AddGoal />}
        />
      ) : emptyOffersAdd ? (
        // Every goal is archived: "clear the filter" would land right here again.
        <NoRecords
          title="No active goals"
          description="Archived goals are under Archived. Add a goal to start tracking again."
          icon={Target}
          action={<AddGoal />}
        />
      ) : goals.length === 0 ? (
        <NoMatches clearHref={PATH} />
      ) : (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Priority</TableHead>
                <TableHead className="hidden text-right md:table-cell">Target</TableHead>
                <TableHead className="hidden text-right md:table-cell">Funded</TableHead>
                <TableHead className="text-right">Progress</TableHead>
                <TableHead className="hidden md:table-cell">Target date</TableHead>
                <TableHead className="w-14">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {goals.map((g) => {
                const progress = getGoalProgress(g.id);
                const pct = progress.fundedFraction;
                const target = formatMoney(
                  { minor: g.targetAmountMinor, currency: g.currency },
                  { wholeUnits: true },
                );
                const funded = formatMoney(
                  { minor: progress.fundedMinor, currency: g.currency },
                  { wholeUnits: true },
                );
                const priority = PRIORITY_LABEL[g.priority] ?? g.priority;
                return (
                  <TableRow key={g.id}>
                    <TableCell>
                      <span className="font-medium">{g.name}</span>
                      {g.archivedAt && (
                        <Badge variant="outline" className="ml-2">
                          Archived
                        </Badge>
                      )}
                      {/* On a phone everything but progress folds under the name. */}
                      <span className="block text-xs text-muted-foreground tabular-nums md:hidden">
                        {priority} · {funded} of {target}
                        {g.targetDate ? ` · by ${g.targetDate}` : ""}
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant={PRIORITY_VARIANT[g.priority] ?? "outline"}>{priority}</Badge>
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">
                      {target}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">
                      {funded}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="hidden h-2 w-16 overflow-hidden rounded-full bg-muted md:block">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{
                              width: `${Math.min(100, Math.round((pct ?? 0) * 100))}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm tabular-nums">
                          {pct !== null ? formatPercent(pct, 0) : "—"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {g.targetDate ?? "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <GoalActions
                        goal={{
                          id: g.id,
                          name: g.name,
                          kind: g.kind,
                          targetAmountMinor: g.targetAmountMinor,
                          currency: g.currency,
                          targetDate: g.targetDate,
                          priority: g.priority,
                          notes: g.notes,
                          archivedAt: g.archivedAt,
                        }}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </DetailPage>
  );
}
