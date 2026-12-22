import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/core/session/guard";
import { getAccounts, getCategories, getRecurringRules, getDueWorklist } from "@/modules/finance";
import { getGoals } from "@/modules/plans";
import type { SearchParams } from "@/lib/list-params";
import { listHref, parseListParams } from "@/lib/list-params";
import { formatMoney } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { todayIso } from "@/lib/dates";
import { fmt } from "../_components/overview-format";
import { AddRecurringRule, RecurringActions } from "./recurring-row-actions";
import { DueWorklist } from "./due-worklist";
import { filterRules, SPEC } from "./list";

export const metadata: Metadata = {
  title: "Recurring — Personal Life OS",
};

const PATH = "/finance/recurring";

type Rule = ReturnType<typeof getRecurringRules>[number];

/** Money leaving each month: active monthly expense and transfer rules. Income would cancel the total. */
function monthlyRows(rules: Rule[]) {
  const today = todayIso();
  const out = rules.filter(
    (r) =>
      r.frequency === "monthly" &&
      !r.archivedAt &&
      !r.pausedAt &&
      r.type !== "income" &&
      (!r.endDate || r.endDate >= today),
  );
  if (out.length === 0) return [];
  const rows = out.map((r) => ({
    label: r.note ?? r.categoryName ?? "Rule",
    value: fmt(r.amountMinor, r.currency),
    hint: `on day ${Number(r.startDate.slice(8, 10))}`,
  }));
  // One total only when every rule is in the same currency.
  const currency = out[0].currency;
  if (out.every((r) => r.currency === currency)) {
    rows.push({
      label: "Total",
      value: fmt(
        out.reduce((sum, r) => sum + r.amountMinor, 0),
        currency,
      ),
      hint: "",
    });
  }
  return rows;
}

export default async function RecurringPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser();
  const state = parseListParams(await searchParams, SPEC);
  const accounts = getAccounts();
  const categories = getCategories();
  const all = getRecurringRules({ includeArchived: true });
  const shown = filterRules(all, state);
  const dueItems = getDueWorklist();
  // Cross-module composition at the app layer — see docs/prd/finance/goal-linked-investments.md.
  const goals = getGoals();
  const monthly = monthlyRows(all);

  return (
    <DetailPage
      title="Recurring"
      actions={
        accounts.length > 0 ? (
          <AddRecurringRule accounts={accounts} categories={categories} goals={goals} />
        ) : undefined
      }
      aside={monthly.length > 0 ? <FactsCard title="Every month" rows={monthly} /> : undefined}
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Due — not yet logged</CardTitle>
        </CardHeader>
        <CardContent>
          <DueWorklist items={dueItems} />
        </CardContent>
      </Card>
      {accounts.length === 0 ? (
        <NoRecords
          title="Add an account first"
          description="Recurring rules run against an account — create one before setting up a schedule here."
          action={
            <Link
              href="/finance/accounts"
              className="text-sm text-primary underline-offset-4 hover:underline"
            >
              Go to Accounts
            </Link>
          }
        />
      ) : all.length === 0 ? (
        <NoRecords
          title="No recurring rules yet"
          description="Add one to get started — e.g. rent, a subscription, an EMI."
          action={<AddRecurringRule accounts={accounts} categories={categories} goals={goals} />}
        />
      ) : (
        <>
          <ListToolbar
            path={PATH}
            spec={SPEC}
            state={state}
            statusLabels={{ active: "Active", archived: "Archived", all: "All" }}
            sortLabels={{ start: "Start date", note: "Note", type: "Type" }}
            searchLabel="Search rules"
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
                    <TableHead>Note</TableHead>
                    <TableHead className="hidden md:table-cell">Type</TableHead>
                    <TableHead className="hidden md:table-cell">Account</TableHead>
                    <TableHead className="hidden md:table-cell">Category</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="hidden md:table-cell">Frequency</TableHead>
                    <TableHead className="hidden md:table-cell">Start date</TableHead>
                    <TableHead className="w-24">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((r) => {
                    const account =
                      r.type === "transfer"
                        ? `${r.accountName} → ${r.toAccountName}`
                        : r.accountName;
                    return (
                      <TableRow key={r.id}>
                        <TableCell>
                          <span className="font-medium">{r.note ?? "—"}</span>
                          {r.archivedAt && (
                            <Badge variant="outline" className="ml-2">
                              Archived
                            </Badge>
                          )}
                          {r.pausedAt && !r.archivedAt && (
                            <Badge variant="warning" className="ml-2">
                              Paused
                            </Badge>
                          )}
                          {/* On a phone everything but the amount folds under the note. */}
                          <span className="block text-xs text-muted-foreground md:hidden">
                            <span className="capitalize">{r.type}</span> · {account}
                            {r.categoryName ? ` · ${r.categoryName}` : ""} ·{" "}
                            <span className="capitalize">{r.frequency}</span> · from {r.startDate}
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground capitalize md:table-cell">
                          {r.type}
                        </TableCell>
                        <TableCell className="hidden md:table-cell">{account}</TableCell>
                        <TableCell className="hidden md:table-cell">
                          {r.categoryName ?? "—"}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatMoney({ minor: r.amountMinor, currency: r.currency })}
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground capitalize md:table-cell">
                          {r.frequency}
                        </TableCell>
                        <TableCell className="hidden tabular-nums md:table-cell">
                          {r.startDate}
                        </TableCell>
                        <TableCell className="text-right">
                          <RecurringActions
                            rule={{
                              id: r.id,
                              type: r.type,
                              accountId: r.accountId,
                              toAccountId: r.toAccountId,
                              categoryId: r.categoryId,
                              amountMinor: r.amountMinor,
                              currency: r.currency,
                              frequency: r.frequency,
                              startDate: r.startDate,
                              endDate: r.endDate,
                              note: r.note,
                              linkedGoalId: r.linkedGoalId,
                              pausedAt: r.pausedAt,
                              archivedAt: r.archivedAt,
                            }}
                            accounts={accounts}
                            categories={categories}
                            goals={goals}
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
      )}
    </DetailPage>
  );
}
