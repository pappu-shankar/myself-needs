import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/core/session/guard";
import { getAccounts } from "@/modules/finance";
import type { SearchParams } from "@/lib/list-params";
import { listHref, parseListParams } from "@/lib/list-params";
import { cn } from "@/lib/utils";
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
import { ListToolbar } from "@/components/patterns/list-toolbar";
import { NoMatches, NoRecords } from "@/components/patterns/list-empty";
import { Money } from "../_components/money";
import { AccountActions, AddAccount } from "./account-row-actions";
import { filterAccounts, SPEC } from "./list";

export const metadata: Metadata = {
  title: "Accounts — Personal Life OS",
};

const PATH = "/finance/accounts";

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser();
  const state = parseListParams(await searchParams, SPEC);
  const all = getAccounts(undefined, { includeArchived: true });
  const shown = filterAccounts(all, state);

  return (
    <ListPage
      title="Accounts"
      description="Bank accounts, cards, loans, and other balances."
      // The empty state offers the same button, so show it once.
      actions={all.length > 0 ? <AddAccount /> : undefined}
    >
      {all.length === 0 ? (
        <NoRecords
          title="No accounts yet"
          description="Add your first account to get started."
          action={<AddAccount />}
        />
      ) : (
        <>
          <ListToolbar
            path={PATH}
            spec={SPEC}
            state={state}
            statusLabels={{ active: "Active", archived: "Archived", all: "All" }}
            sortLabels={{ name: "Name", balance: "Balance", type: "Type" }}
            searchLabel="Search accounts"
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
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead className="w-14">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((a) => {
                    const type = a.type.replace("_", " ");
                    return (
                      <TableRow key={a.id}>
                        <TableCell>
                          <Link
                            href={`/finance/transactions?accountId=${a.id}`}
                            className="font-medium text-primary underline-offset-4 hover:underline"
                          >
                            {a.name}
                          </Link>
                          {a.archivedAt && (
                            <Badge variant="outline" className="ml-2">
                              Archived
                            </Badge>
                          )}
                          {/* On a phone the type folds under the name. */}
                          <span className="block text-xs text-muted-foreground capitalize md:hidden">
                            {type}
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground capitalize md:table-cell">
                          {type}
                        </TableCell>
                        <TableCell
                          className={cn(
                            "text-right tabular-nums",
                            a.balanceMinor < 0 && "text-destructive",
                          )}
                        >
                          <Money minor={a.balanceMinor} currency={a.currency} />
                        </TableCell>
                        <TableCell className="text-right">
                          <AccountActions
                            account={{
                              id: a.id,
                              name: a.name,
                              type: a.type,
                              openingBalanceMinor: a.openingBalanceMinor,
                              currency: a.currency,
                              excludeFromNetWorth: a.excludeFromNetWorth,
                              archivedAt: a.archivedAt,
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
      )}
    </ListPage>
  );
}
