import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import {
  getBudgetsForMonth,
  getCategories,
  getCategoriesByType,
  getIncomeExpenseReport,
} from "@/modules/finance";
import { todayIso } from "@/lib/dates";
import type { SearchParams } from "@/lib/list-params";
import { listHref, parseListParams } from "@/lib/list-params";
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
import { ListToolbar } from "@/components/patterns/list-toolbar";
import { NoMatches, NoRecords } from "@/components/patterns/list-empty";
import { FactsCard } from "@/components/ui/side-cards";
import { fmt } from "../_components/overview-format";
import { AddCategory, CategoryActions } from "./category-row-actions";
import { filterCategories, SPEC } from "./list";

export const metadata: Metadata = {
  title: "Categories — Personal Life OS",
};

const PATH = "/finance/categories";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function thisMonthFacts() {
  const report = getIncomeExpenseReport({ months: 1 });
  const budgeted = new Set(getBudgetsForMonth().map((b) => b.categoryId));
  const unbudgeted = getCategoriesByType("expense").filter((c) => !budgeted.has(c.id)).length;
  const largest = report.categoryBreakdown[0]?.categoryName;
  return [
    { label: "Spent", value: fmt(report.totalExpense.baseMinor, report.baseCurrency) },
    ...(largest ? [{ label: "Largest", value: largest }] : []),
    { label: "Without a budget", value: String(unbudgeted) },
  ];
}

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser();
  const state = parseListParams(await searchParams, SPEC);
  const all = getCategories({ includeArchived: true });
  const shown = filterCategories(all, state);
  const monthName = MONTHS[Number(todayIso().slice(5, 7)) - 1];

  return (
    <DetailPage
      title="Categories"
      aside={
        <FactsCard
          title={monthName}
          rows={thisMonthFacts()}
          href="/finance/budgets"
          link="Budgets"
        />
      }
      // The empty state offers the same button, so show it once.
      actions={all.length > 0 ? <AddCategory /> : undefined}
    >
      {all.length === 0 ? (
        <NoRecords
          title="No categories yet"
          description="Add your first category to get started."
          action={<AddCategory />}
        />
      ) : (
        <>
          <ListToolbar
            path={PATH}
            spec={SPEC}
            state={state}
            statusLabels={{ active: "Active", archived: "Archived", all: "All" }}
            sortLabels={{ name: "Name", newest: "Newest", type: "Type" }}
            searchLabel="Search categories"
          />
          {shown.length === 0 ? (
            <NoMatches
              clearHref={listHref(PATH, state, SPEC, { query: "", status: SPEC.statuses[0] })}
            />
          ) : (
            <Card className="py-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden md:table-cell">Type</TableHead>
                    <TableHead className="w-14">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell>
                        <span className="font-medium">{category.name}</span>
                        {category.archivedAt && (
                          <Badge variant="outline" className="ml-2">
                            Archived
                          </Badge>
                        )}
                        {/* On a phone the type column folds under the name. */}
                        <span className="block text-xs text-muted-foreground capitalize md:hidden">
                          {category.type}
                        </span>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground capitalize md:table-cell">
                        {category.type}
                      </TableCell>
                      <TableCell className="text-right">
                        <CategoryActions
                          category={{
                            id: category.id,
                            name: category.name,
                            type: category.type,
                            archivedAt: category.archivedAt,
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </>
      )}
    </DetailPage>
  );
}
