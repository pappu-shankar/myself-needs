import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import Link from "next/link";
import { getAccounts } from "@/modules/finance";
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
import { Money } from "../_components/money";
import { AddAccountDialog } from "./add-account-dialog";
import { AccountRowActions } from "./account-row-actions";

export const metadata: Metadata = {
  title: "Accounts — Personal Life OS",
};

export default async function AccountsPage() {
  await requireUser();
  const accounts = getAccounts(undefined, { includeArchived: true });

  return (
    <>
      <PageHeader title="Accounts" description="Bank accounts, cards, loans, and other balances." />

      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-medium">All accounts</h2>
        <AddAccountDialog />
      </div>

      {accounts.length === 0 ? (
        <EmptyState title="No accounts yet" description="Add your first account to get started." />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((a) => (
                <TableRow key={a.id} className={a.archivedAt ? "opacity-50" : undefined}>
                  <TableCell>
                    <Link
                      href={`/finance/transactions?accountId=${a.id}`}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {a.name}
                    </Link>
                    {a.archivedAt && (
                      <span className="text-muted-foreground ml-2 text-xs">(archived)</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground capitalize">
                    {a.type.replace("_", " ")}
                  </TableCell>
                  <TableCell
                    className={`text-right tabular-nums ${a.balanceMinor < 0 ? "text-destructive" : ""}`}
                  >
                    <Money minor={a.balanceMinor} currency={a.currency} />
                  </TableCell>
                  <TableCell>
                    <AccountRowActions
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
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  );
}
