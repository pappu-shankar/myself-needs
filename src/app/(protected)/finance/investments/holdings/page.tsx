import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/core/session/guard";
import {
  getAccounts,
  getSchemeTemplates,
  getHoldingsWithValue,
  getHoldingHistories,
} from "@/modules/finance";
import { getGoals } from "@/modules/plans";
import type { SearchParams } from "@/lib/list-params";
import { listHref, parseListParams } from "@/lib/list-params";
import { buttonVariants } from "@/components/ui/button";
import { ListPage } from "@/components/patterns/page-templates";
import { ListToolbar } from "@/components/patterns/list-toolbar";
import { NoMatches, NoRecords } from "@/components/patterns/list-empty";
import { AddHolding } from "./holding-actions";
import { HoldingDetail } from "./holding-detail";
import { HoldingsTable } from "./holdings-table";
import { filterHoldings, SPEC } from "./list";

export const metadata: Metadata = {
  title: "Holdings — Investments — Personal Life OS",
};

const PATH = "/finance/investments/holdings";

export default async function HoldingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser();
  const state = parseListParams(await searchParams, SPEC);
  const accounts = getAccounts();
  const schemeTemplates = getSchemeTemplates();
  const allHoldings = getHoldingsWithValue(undefined, { includeArchived: true });
  const holdings = allHoldings.filter((h) => !h.archivedAt);
  // Cross-module composition at the app layer, not a finance→plans import —
  // see docs/prd/finance/goal-linked-investments.md.
  const goals = getGoals();
  const goalNameById = new Map(goals.map((g) => [g.id, g.name]));
  const shown = filterHoldings(allHoldings, state);

  const { cashFlowsByHolding, valuationsByHolding } = getHoldingHistories(
    holdings.map((h) => h.id),
  );

  const add = <AddHolding accounts={accounts} schemeTemplates={schemeTemplates} goals={goals} />;

  return (
    <ListPage
      title="Holdings"
      actions={
        <>
          <Link
            href="/finance/investments/holdings/import"
            className={buttonVariants({ variant: "outline" })}
          >
            Import broker file
          </Link>
          {add}
        </>
      }
    >
      {allHoldings.length === 0 ? (
        <NoRecords
          title="No holdings yet"
          description="Add your first holding to get started."
          action={add}
        />
      ) : (
        <>
          <ListToolbar
            path={PATH}
            spec={SPEC}
            state={state}
            statusLabels={{
              active: "Active",
              open: "Open",
              closed: "Closed",
              archived: "Archived",
            }}
            sortLabels={{ name: "Name", value: "Value", xirr: "XIRR" }}
            searchLabel="Search holdings"
          />
          {shown.length === 0 ? (
            <NoMatches
              clearHref={listHref(PATH, state, SPEC, { query: "", status: SPEC.statuses[0] })}
            />
          ) : (
            <HoldingsTable
              holdings={shown}
              goalNameById={goalNameById}
              accounts={accounts}
              schemeTemplates={schemeTemplates}
              goals={goals}
            />
          )}
        </>
      )}

      <HoldingDetail
        key={holdings[0]?.id ?? "none"}
        holdings={holdings}
        cashFlowsByHolding={cashFlowsByHolding}
        valuationsByHolding={valuationsByHolding}
      />
    </ListPage>
  );
}
