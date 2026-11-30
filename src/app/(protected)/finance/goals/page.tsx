import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getGoals, getGoalProgress } from "@/modules/finance";
import { formatMoney, formatPercent } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Target } from "lucide-react";
import { AddGoalDialog } from "./add-goal-dialog";
import { GoalRowActions } from "./goal-row-actions";

export const metadata: Metadata = {
  title: "Goals — Personal Life OS",
};

const PRIORITY_LABEL: Record<string, string> = {
  essential: "Essential",
  important: "Important",
  lifestyle: "Lifestyle",
};

const PRIORITY_CLASS: Record<string, string> = {
  essential: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  important: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  lifestyle: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
};

export default async function GoalsPage() {
  await requireUser();
  const goals = getGoals();

  return (
    <>
      <PageHeader title="Goals" description="Financial goals, funding, and progress." />

      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-medium">All goals</h2>
        <AddGoalDialog />
      </div>

      {goals.length === 0 ? (
        <EmptyState
          title="No goals yet"
          description="Add your first financial goal to start tracking progress."
          icon={Target}
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead className="text-right">Target</TableHead>
                <TableHead className="text-right">Funded</TableHead>
                <TableHead className="text-right">Progress</TableHead>
                <TableHead>Target date</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {goals.map((g) => {
                const progress = getGoalProgress(g.id);
                const pct = progress.fundedFraction;
                return (
                  <TableRow key={g.id}>
                    <TableCell className="font-medium">{g.name}</TableCell>
                    <TableCell>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_CLASS[g.priority] ?? ""}`}
                      >
                        {PRIORITY_LABEL[g.priority] ?? g.priority}
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(
                        { minor: g.targetAmountMinor, currency: g.currency },
                        { wholeUnits: true },
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(
                        { minor: progress.fundedMinor, currency: g.currency },
                        { wholeUnits: true },
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="h-2 w-16 overflow-hidden rounded-full bg-muted">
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
                    <TableCell className="text-muted-foreground">{g.targetDate ?? "—"}</TableCell>
                    <TableCell>
                      <GoalRowActions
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
    </>
  );
}
