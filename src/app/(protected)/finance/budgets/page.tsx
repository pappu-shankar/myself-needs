import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/core/session/guard";
import { getCategoriesByType, getBudgetsForMonth } from "@/modules/finance";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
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
import { MoneyFigure } from "../_components/money";
import { AddBudget } from "./add-budget";

export const metadata: Metadata = {
  title: "Budgets — Personal Life OS",
};

export default async function BudgetsPage() {
  await requireUser();
  const expenseCategories = getCategoriesByType("expense");
  const budgets = getBudgetsForMonth();

  return (
    <ListPage
      title="Budgets"
      description="Monthly spending limits by category."
      actions={
        expenseCategories.length > 0 ? <AddBudget categories={expenseCategories} /> : undefined
      }
    >
      {expenseCategories.length === 0 ? (
        <NoRecords
          title="Add an expense category first"
          description="Budgets are set per category — create an expense category before setting a monthly limit."
          action={
            <Link
              href="/finance/categories"
              className="text-sm text-primary underline-offset-4 hover:underline"
            >
              Go to Categories
            </Link>
          }
        />
      ) : budgets.length === 0 ? (
        <NoRecords
          title="No budgets set for this month"
          description="Add a monthly limit for a category to get started."
          action={<AddBudget categories={expenseCategories} />}
        />
      ) : (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead className="hidden text-right md:table-cell">Monthly limit</TableHead>
                <TableHead className="hidden text-right md:table-cell">Spent</TableHead>
                <TableHead className="text-right">Remaining</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {budgets.map((b) => {
                const remaining = b.monthlyLimitMinor - b.spend.baseMinor;
                // Null when the spend figure is incomplete: "over budget" needs
                // the whole number, and a budget that looks under because a
                // currency would not convert is the worst way to be wrong.
                const isOver = b.overBudget;
                return (
                  <TableRow key={b.categoryId}>
                    <TableCell>
                      <span className="font-medium">{b.categoryName}</span>
                      {/* On a phone the limit and spend fold under the name. */}
                      <span className="block text-xs text-muted-foreground tabular-nums md:hidden">
                        {formatMoney({ minor: b.monthlyLimitMinor, currency: b.currency })} limit ·{" "}
                        <MoneyFigure aggregate={b.spend} /> spent
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">
                      {formatMoney({ minor: b.monthlyLimitMinor, currency: b.currency })}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">
                      <MoneyFigure aggregate={b.spend} />
                    </TableCell>
                    <TableCell
                      className={cn("text-right tabular-nums", isOver && "text-destructive")}
                    >
                      {isOver === null
                        ? "—"
                        : isOver
                          ? `Over by ${formatMoney({ minor: Math.abs(remaining), currency: b.currency })}`
                          : formatMoney({ minor: remaining, currency: b.currency })}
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
