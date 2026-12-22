import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getGoals } from "@/modules/plans";
// Cross-module composition at the app layer, not a plans→finance import —
// see docs/prd/finance/goal-linked-investments.md.
import { CURRENCIES, getBaseCurrency, getHoldingsByGoalId } from "@/modules/finance";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DetailPage } from "@/components/patterns/page-templates";
import { FactsCard } from "@/components/ui/side-cards";
import { NoRecords } from "@/components/patterns/list-empty";
import { AddGoal } from "./add-goal";
import { GoalRow } from "./goal-row";

export const metadata: Metadata = {
  title: "Plans — Personal Life OS",
};

export default async function PlansPage() {
  await requireUser();
  const goals = getGoals();
  const tracked = goals.filter((g) => g.progressPercent !== null);
  const averageProgress =
    tracked.length > 0
      ? Math.round(tracked.reduce((sum, g) => sum + (g.progressPercent ?? 0), 0) / tracked.length)
      : null;
  const mustHave = goals.filter((g) => g.priority === "must_have").length;
  const addGoal = <AddGoal baseCurrency={getBaseCurrency()} currencies={CURRENCIES} />;

  return (
    <DetailPage
      title="Plans"
      // The empty state offers the same button, so show it once.
      actions={goals.length > 0 ? addGoal : undefined}
      aside={
        goals.length > 0 ? (
          <FactsCard
            title="This year"
            rows={[
              { label: "Goals", value: goals.length },
              { label: "Must have", value: mustHave, hint: "top priority" },
              ...(averageProgress !== null
                ? [
                    {
                      label: "Average progress",
                      value: `${averageProgress}%`,
                      hint: "tracked goals",
                    },
                  ]
                : []),
            ]}
          />
        ) : undefined
      }
    >
      {goals.length === 0 ? (
        <NoRecords
          title="No goals yet"
          description="Add your first goal to start tracking."
          action={addGoal}
        />
      ) : (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Priority</TableHead>
                <TableHead className="hidden md:table-cell">Target date</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead className="hidden md:table-cell">Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {goals.map((g) => (
                <GoalRow
                  key={g.id}
                  goal={g}
                  linkedHoldings={g.type === "financial" ? getHoldingsByGoalId(g.id) : []}
                />
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </DetailPage>
  );
}
