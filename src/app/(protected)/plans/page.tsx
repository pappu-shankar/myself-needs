import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getGoals } from "@/modules/plans";
// Cross-module composition at the app layer, not a plans→finance import —
// see docs/prd/finance/goal-linked-investments.md.
import { getHoldingsByGoalId } from "@/modules/finance";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ListPage } from "@/components/patterns/page-templates";
import { NoRecords } from "@/components/patterns/list-empty";
import { AddGoal } from "./add-goal";
import { GoalRow } from "./goal-row";

export const metadata: Metadata = {
  title: "Plans — Personal Life OS",
};

export default async function PlansPage() {
  await requireUser();
  const goals = getGoals();

  return (
    <ListPage
      title="Plans"
      description="Financial and non-financial goals, sorted by priority."
      // The empty state offers the same button, so show it once.
      actions={goals.length > 0 ? <AddGoal /> : undefined}
    >
      {goals.length === 0 ? (
        <NoRecords
          title="No goals yet"
          description="Add your first goal to start tracking."
          action={<AddGoal />}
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
    </ListPage>
  );
}
