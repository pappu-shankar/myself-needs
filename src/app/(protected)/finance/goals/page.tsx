import type { Metadata } from "next";
import { Target } from "lucide-react";
import { requireUser } from "@/modules/core/session/guard";
import { getGoals, getGoalProgress } from "@/modules/finance";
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
import { ListPage } from "@/components/patterns/page-templates";
import { NoRecords } from "@/components/patterns/list-empty";
import { AddGoal, GoalActions } from "./goal-row-actions";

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

export default async function GoalsPage() {
  await requireUser();
  const goals = getGoals();

  return (
    <ListPage
      title="Goals"
      description="Financial goals, funding, and progress."
      // The empty state offers the same button, so show it once.
      actions={goals.length > 0 ? <AddGoal /> : undefined}
    >
      {goals.length === 0 ? (
        <NoRecords
          title="No goals yet"
          description="Add your first financial goal to start tracking progress."
          icon={Target}
          action={<AddGoal />}
        />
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
    </ListPage>
  );
}
